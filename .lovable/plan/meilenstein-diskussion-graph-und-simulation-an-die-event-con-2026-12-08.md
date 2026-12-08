# Meilenstein: Diskussion, Graph und Simulation an die Event-Config koppeln

## Was "saubere Kopplung" konkret heißt

Heute entscheidet der Code selbst, wie ein Event aussieht und sich verhält. Beispiele aus dem Ist-Stand:
- Die Diskussionsseite bekommt Schalter wie `wediumPresentation`, `simDataset`, `mode='sim'` von außen und lädt Wedium-Hintergründe fest verdrahtet.
- `/go` und `/wedium/go` raten aus URL-Parametern, welche Darstellung und welcher Datensatz gilt.
- Ein Link zu `freemind.chat/wedium` steht fest in der Diskussionsseite.
- Die Event-Config beschreibt Graph-Layout, Hintergrund, Node-Stil und Simulation bereits – wird aber von Diskussion und Graph noch gar nicht gelesen.

Ziel: Die Diskussion fragt nur noch "Welches Event bin ich?" und liest alles Weitere aus der Config: Thema, Darstellung (Hintergrund, Node-Stil, Ringe, Punktanzeige), Layout-Algorithmus, Funktionen (Umfrage, Spätanmeldung), Links. Ein neues Event im Dashboard bekommt dadurch automatisch eine funktionierende Diskussion und einen Graphen, ohne Codeänderung. Globale Design-Änderungen wirken überall, weil es nur noch einen Renderer gibt.

## Simulation: Vorschlag

Zwei klar getrennte Dinge statt "eine Sim pro Event":

1. **Showcase-Sim (genau eine, für `/`)**
   - Der bestehende KI-Datensatz bleibt die einzige simulierte Diskussion.
   - Sie bekommt eine eigene Sim-Config (`showcase-sim`), die kein Event ist: Thema, Datensatz, Tempo und Darstellung. Sie läuft durch denselben Renderer. Design-/UI-Änderungen kommen also automatisch an.
   - Wedium-Einbettungen verwenden dieselbe Sim und ändern nur die Darstellung über ihre Config.

2. **Playback abgeschlossener Events (kein simulierter Inhalt)**
   - Für Events in der Phase `ended` wird die echte, aufgezeichnete Diskussion (Meinungen, Nachrichten, Wertungen mit Zeitstempeln) im Zeitraffer abgespielt.
   - Es werden keine neuen Daten geschrieben; das Abspielen ist rein lesend. Das ist der Unterschied zur heutigen Sim, die Ereignisse in eine eigene Sim-Diskussion schreibt.
   - Der August-Test wird zum ersten Playback-Fall. Sein bisheriger Sim-Datensatz bleibt vorerst unangetastet, bis das Playback gleichwertig ist.
   - Im Dashboard gibt es einen Schalter pro Event: "Playback anbieten" (an/aus).

## Schritte

1. **Config vervollständigen**: fehlende Felder (Hintergrundbilder, Partner-Link, Playback an/aus, eigene Sim-Config) ergänzen; DB-Events bekommen sinnvolle Standardwerte.
2. **Ein Event-Kontext für die Diskussion**: Diskussion und Graph lesen Thema, Darstellung und Funktionen nur noch aus der Config. Die Schalter `wediumPresentation` und fest verdrahtete Wedium-Bilder/-Links fallen weg.
3. **Graph an die Config**: Layout-Algorithmus, Ringe, Node-Stil, Hintergrund und Punktanzeige kommen aus `graph`. Das heutige Layout wird als erste Strategie registriert, das Aussehen bleibt identisch.
4. **`/go`-Routen vereinfachen**: Routen lösen das Event auf und übergeben nur noch den Slug, statt Darstellung aus URL-Parametern zu raten. Bestehende Einbettungs-Links funktionieren weiter.
5. **Showcase-Sim an ihre eigene Sim-Config hängen**, ohne Änderungen an Replay-Timing oder Datensatz.
6. **Playback (lesend) für abgeschlossene Events** als eigener Modus im selben Renderer; zuerst für den August-Test.
7. **Doku und Tests**: `docs/EVENTS.md`, `docs/CURRENT_STATE.md` aktualisieren, Doku-Audit grün; Tests, dass Wedium und `/` vorher wie nachher dieselbe Darstellung bekommen und Playback nichts schreibt.

Schritte 1–5 sind der Kern. Schritt 6 kann als separater Schub folgen.

## Was gleich bleibt

- Landingpages bleiben manuell.
- Login/Kontakt-Logik, Mails und Admin sind nicht betroffen.
- Wedium, August und `/` sehen nach den Schritten 1–5 genauso aus wie vorher.

## Technische Details

- Neuer `EventDiscussionProvider` (Slug -> `EventConfig` via `useAllEvents`), ersetzt `WediumPresentationContext` und die Props `wediumPresentation`/`standaloneWedium`.
- `EventConfig` erweitert um `presentation.assets` (Screen-Hintergrund, Disc), `links.partner?`, und `playback: { enabled; speed }`.
- Eigene `SimulationConfig` (`src/config/simulation.ts`) mit denselben Darstellungs-/Graph-Typen wie `EventConfig`; der Renderer akzeptiert Event- oder Sim-Config.
- Graph-Strategien unter `src/lib/graph-algorithms/` mit dem bestehenden `disagreement-polar` als Default; nicht implementierte Strategien fallen mit Warnung auf den Default zurück.
- Playback liest über eine neue nur lesende RPC, die Ereignisse nach Zeitstempel sortiert für das Thema des Events liefert, und speist sie in den bestehenden deduplizierten Animationspfad. Es nutzt weder `sim-replay` noch dessen Cursor/Lease.
- AGENTS.md-Regel "Replay datasets share one renderer..." wird um die Abgrenzung Showcase-Sim vs. lesendes Playback ergänzt.
