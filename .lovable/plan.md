# Vorab-Phase streichen, vor Start immer Sim

## Ziel
Es gibt nur noch zwei Zustände pro Event:
- **Vor dem Start:** Unter `/…/go` läuft immer die Simulation – im Design und Layout des jeweiligen Events (gleiche Event-Config). Die Inhalte sind immer dieselbe bestehende Showcase-Sim; pro Event wird nichts neu generiert, es entstehen keine KI-Kosten. Interaktiv ausprobierbar, nichts landet in der echten Diskussion.
- **Ab Start:** Echte Diskussion; Meinung abgeben und Chatten sind gleichzeitig offen.

Kein Countdown-Fenster, kein „Meinung schon abgeben“, kein Warte-Screen mehr.

## Ablauf für Nutzer
```text
Landingpage -> Teilnehmen -> Passphrase
/go vor Start   -> Sim (Event-Look) + kleiner Hinweis "Startet am … um …"
/go ab Start    -> echte Diskussion: Meinung posten, dann chatten
```

## Änderungen
1. **Phasen:** Nur noch `prelaunch` und `discussion`. Startzeit ist allein `discussion_open_at`; `opinions_open_at` wird nicht mehr ausgewertet und im Admin ausgeblendet.
2. **Gate:** `waiting` und den Pre-Event-`countdown` entfernen. Vor dem Start wird ohnehin die Sim gezeigt, daher braucht die echte Diskussion kein Vorab-Gate mehr.
3. **Sim vor Start:** `EventGo` zeigt vor dem Start weiterhin die Vorschau-Sim, jetzt garantiert mit der Presentation-Config des Events (Slug wird immer durchgereicht). Ein kleiner Start-Hinweis (Datum/Uhrzeit, DE/EN) erscheint in der freien Kopfzone, ohne Überlappung.
4. **Server:** Meinungsabgabe im echten Event-Thema wird auf `discussion_open_at` umgestellt (statt `opinions_open_at`), damit niemand vor Start über Umwege posten kann. Chat-Sperre bleibt wie sie ist.
5. **Mails:** Texte prüfen, die „Meinung schon jetzt abgeben“ versprechen, und auf „Am … geht's los“ umstellen.
6. **Tests & Doku:** `gate.test.ts` und Phasen-Test anpassen (ein Test: vor Start keine echte Diskussion / Meinungsabgabe gesperrt; ab Start offen). `docs/` aktualisieren, Doku-Audit laufen lassen.

## Technische Details
- `useEventPhaseSettings.ts`: `EventPhase = 'prelaunch' | 'discussion'`, Phase nur aus `discussionOpenAt`.
- `lib/discussion/gate.ts`: Variante `waiting` und Zweig `phase==='submission'` entfernen; `TTGateOverlay` entsprechend kürzen.
- Migration: `create_opinion`-Funktion liest `event_setting('discussion_open_at')`. Bestehende Daten bleiben unverändert.
- `EventGo`: `presentationSlug` fällt auf `eventSlug` zurück; Start-Hinweis als eigene Komponente im Top-Slot.
- Wedium-Mailvorlagen und `send-campaign-emails` auf Vorab-Formulierungen prüfen.
