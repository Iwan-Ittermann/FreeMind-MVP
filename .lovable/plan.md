# Anmeldung in der Event-Ansicht aufräumen

## Was ich gefunden habe

- `play` steht inzwischen auf „Live". Du bist angemeldet, aber noch kein Teilnehmer von `play` – deshalb erscheint der Hinweiskasten für Besucher ohne Zugang.
- Dieser Kasten kennt nur zwei Zustände („Teilnehmer" / „nicht Teilnehmer") und fragt nie, ob jemand schon angemeldet ist. Darum steht dort „Du hast bereits eine Passphrase?", obwohl das Gerät deine Passphrase längst kennt.
- Der Wedium-Link kommt daher, dass neue Events ohne eigenen Eintrag die Darstellung der Schau-Simulation erben, und in der ist der Wedium-Link fest hinterlegt.
- „Öffnen" ist der passwortgeschützte Testzugang aus der Wedium-Zeit. Er wird überall ohne Bedingung angezeigt (Hinweiskasten und Countdown-Bildschirm).
- Im Zahnrad-Menü wird „Du hast bereits eine Passphrase?" samt „Melde dich mit einer anderen Passphrase an …" immer gezeigt, auch neben „Abmelden".

## Zielverhalten

Drei klare Zustände, der Hinweiskasten erscheint nur noch im ersten:

```text
Nicht angemeldet, Gerät kennt keine Passphrase
  -> „Jetzt teilnehmen" (führt zur Beitrittsseite dieses Events)
  -> „Du hast bereits eine Passphrase?" (öffnet die Anmeldung)

Gerät kennt die Passphrase, aber noch kein Teilnehmer dieses Events
  -> kein Kasten: ganz normale Ansicht mit dem üblichen Knopf zum Meinung-Schreiben;
     der Beitritt passiert dabei automatisch im Hintergrund

Teilnehmer
  -> kein Kasten, direkt Meinung schreiben
```

Zahnrad-Menü:

```text
Angemeldet       -> Passphrase anzeigen/kopieren, „Abmelden". Sonst nichts.
Nicht angemeldet -> „Mit gemerkter Passphrase anmelden" (falls vorhanden),
                    Passphrase-Eingabe, „Jetzt teilnehmen"
```

Kontowechsel läuft damit wie üblich: abmelden, dann mit der anderen Passphrase anmelden.

## Schritte

1. Anmelde-Link pro Event: Der Kasten verweist immer auf die Beitrittsseite des eigenen Events (eigene Landingpage, sonst `/<slug>/join`). Der Wedium-Link entfällt überall, auch bei Wedium selbst und in der Schau-Simulation – das Event ist vorbei.
2. Neue Events erben keine Wedium-Verweise mehr: Sie bekommen eine neutrale Darstellung und bekommen ihr Theme über das Erstellungsformular zugewiesen (Auswahl Nebula, Signal, Gradient oder „Standard übernehmen", später im Theme-Tab änderbar). Dabei prüfe ich, was sie sonst noch aus der Simulation übernehmen, und behebe das gleich mit (der offene Punkt „Wedium-Vererbung bei neuen Events"). Zusätzlich kommt die Theme-Auswahl zurück ins Zahnrad-Menü: Das im Admin eingestellte Theme ist dort einfach vorausgewählt, und jeder Besucher kann es ändern. Die Wahl gilt pro Event: Wer das Event wechselt, kann dort ein anderes Theme wählen und die Events so auseinanderhalten; das Gerät merkt sich die Wahl je Event. City, Arcane und Classic lösche ich komplett (Auswahl, Darstellung und Bilddateien); übrig bleiben Nebula, Signal und neu „Gradient": Der bisherige Wedium-Look (heller Farbverlauf, Ringe, Personen-Figuren als Punkte) wird ein eigenes, frei wählbares Theme – ohne Wedium-Logo und -Schriftzug. Das Wedium-Event selbst bekommt „Gradient" als Vorgabe, sieht also aus wie bisher. Ein Event, das noch eines der gelöschten Themes eingestellt hat, zeigt automatisch den Standard.
3. „Öffnen" entfernen: Der Testzugang wird komplett ausgebaut, ohne Ausnahme für Wedium. Der Link verschwindet aus Hinweiskasten und Countdown-Bildschirm, das Passwortfenster dahinter ebenfalls.
4. Hinweiskasten auf die drei Zustände umbauen: Kennt das Gerät die Passphrase, sieht man die normale Ansicht; beim ersten Schreiben wird mit der gemerkten Passphrase über den bestehenden Beitrittsweg beigetreten (inklusive Meldung, wenn das Event geschlossen ist).
5. Zahnrad-Menü bereinigen: Passphrase-Eingabe nur für nicht Angemeldete, Text „Melde dich mit einer anderen Passphrase an …" entfällt in beiden Sprachen.
6. Prüfung im Browser auf `/play/go` (Tablet- und Handybreite): unangemeldet, angemeldet ohne Teilnahme → normaler Knopf → Meinung wird gepostet und man ist Teilnehmer, Zahnrad in beiden Zuständen, Abmelden und Wiederanmelden mit anderer Passphrase. Kurze Gegenprobe auf `/berlin/go`, dass die Ansicht weiter lädt und dort ebenfalls weder Wedium-Link noch „Öffnen" erscheinen.

## Technische Details

- Zustände als reine Funktion `registerPromptState({ signedIn, hasDevicePassphrase, isParticipant })` mit Test; `TTRegisterPrompt` und `TTAccountMenu` lesen beide daraus, damit sie sich nicht mehr widersprechen.
- `resolveDiscussionPresentation(slug)`: Registry-Event → dessen Konfiguration; natives Event → neutrale Darstellung; kein Slug → `SHOWCASE_SIM` wie bisher.
- Testzugang ausbauen: `TTDemoAccessPanel` samt `useDemoAccess`/`openDemoAccess`/`clearDemoAccess`, die Links in `TTRegisterPrompt` und `TTGateOverlay`, die `demoAccess`-Bedingung in `Discussion` und die Texte `tt.demo.*`. Vorher prüfe ich, welche Backend-Funktion nur dafür da ist, und entferne sie mit.
- Wedium-Link ausbauen: `WEDIUM_PARTNER_LINK`, `links.partner` in Typen, Registry und `SHOWCASE_SIM`, `partnerLink`-Prop.
- Theme im Erstellungsformular: `CreateEventDialog` bekommt die Theme-Auswahl aus `ThemePanel` und schreibt nach dem Anlegen `<slug>_theme` (leer bei „Standard übernehmen"); kein Schema-Änderung.
- Automatischer Beitritt beim ersten Schreiben: `loginToEvent(slug)` mit gemerkter Passphrase, falls dort noch kein Konto besteht `signupToEvent(slug)`; danach `is-verified` neu laden und die Meinung absenden. Keine Änderung an Datenbank oder Beitrittsfunktion; die Sperren (Phase, Datumsfenster) bleiben serverseitig wie sie sind – Loophole-Checkliste gehe ich dabei durch.
- Theme im Zahnrad: `resolveTheme` bekommt eine dritte, vorrangige Stufe (Besucherwahl › Event › Standard) mit Test (ohne Besucherwahl gilt das Event-Theme, keine eigene „Vorgabe"-Option); die Wahl liegt je Event-Slug als Geräte-Einstellung im Browser (wie die Sprache), nicht am Konto, damit sie auch vor der Anmeldung gilt. Auswahl in `TTAccountMenu`, zweisprachig. Der Hintergrund Auge/Kosmos bleibt Admin-Vorgabe pro Event. Die Architekturregel „kein Besucher-Override im Zahnrad" in `AGENTS.md` und `docs/THEMES.md` wird entsprechend ersetzt.
- Theme „Gradient": `ThemeName` um `gradient` erweitern; die heute an `presentation === 'wedium'` und `graph.visuals` (`wedium-rings`, `wedium-avatars`, 20 Ringe) hängenden Stellen (`Discussion`, `TTScreen`, `SignalRenderer`, `SignalZones`, `SignalNode`, CSS `.wedium-theme`/`.wedium-discussion`) lesen stattdessen das aufgelöste Theme; nur das Logo in `TTHeader` bleibt am Wedium-Event. Bei Gradient ersetzt der eigene Ring-Hintergrund Auge/Kosmos. `wedium_theme` wird auf `gradient` gesetzt; Architekturregel zum Wedium-Look in `AGENTS.md` anpassen. Prüfung: `/play/go` mit Gradient auf Handy und Tablet, Umschalten zwischen allen drei Themes ohne Überlappung.
- Themes löschen: `city`, `arcane`, `classic` aus `ThemeName`/`isThemeName`, Registry, Renderer-Ordnern, Assets, Admin-Auswahl und Texten; vorher mit `rg` alle Verwender suchen. Gespeicherte Altwerte gelten als ungültig und erben den Standard (bestehende Regel in `resolveTheme`).
- `tt.switchAccountHint` aus `de.json`/`en.json` entfernen; `passphraseSwitch`-Prop entfällt, wenn danach unbenutzt.
- `docs/EVENTS.md` und `AGENTS.md` (Regel zur Darstellung nativer Events) im selben Commit, `bun scripts/docs-audit.ts`.

## Optionale Ideen

- Beim ersten Öffnen eines neuen Events automatisch mit der gemerkten Passphrase anmelden, wenn dort schon ein Konto besteht (spart auch den einen Klick für Wiederkehrer).
