# Lock-Screen statt Vorab-Phase, Slug-Routen, Zahnrad-Login

## Ziel
- Pro Event nur noch zwei Zustände: **vor Start** ein Lock-Screen mit echtem Event-Thema und Countdown, **ab Start** die offene Diskussion (Meinung + Chat gleichzeitig). Keine Submission-Phase, kein Warte-Screen, keine fremde Sim vor dem Event.
- Kein ungescaptes `/go` mehr: alles läuft über `/:slug/go`.
- Zahnrad-Menü zeigt klar, ob man angemeldet ist, und bietet Login/Logout passend zum Zustand.

## Ablauf für Nutzer
```text
Landingpage /:slug  -> Teilnehmen (/:slug/join) -> Passphrase -> optional Kontaktkanal
/:slug/go vor Start -> Lock-Screen: Thema, Countdown, "Teilnehmen" bzw. "Du bist dabei"
/:slug/go ab Start  -> Diskussion lesen (Gast) / Meinung + Chat (angemeldet)
nach Ende           -> Read-only + persönliche Bilanz
Event A -> Event B  -> 1 Klick "Mit gemerkter Passphrase fortfahren" (getrennte Identität)
```

## Zahnrad-Menü
| Zustand | Anzeige |
|---|---|
| Gast, keine gemerkte Passphrase | Status "Gast – nur Lesen", Passphrase-Eingabe, Link "Teilnehmen" (/:slug/join) |
| Gast, Passphrase auf Gerät (anderes Event) | Status "Gast", 1-Klick "Mit gemerkter Passphrase anmelden" |
| Angemeldet | Status "Angemeldet bei [Event]", Passphrase anzeigen/kopieren, Ansichtsoptionen, "Eigene Meinung löschen", Logout (vergisst Passphrase auf dem Gerät) |
| Vor Start / nach Ende | wie oben, aber ohne "Meinung löschen" vor Start |

## Änderungen
1. **Phasen:** nur `prelaunch` und `discussion`; Start allein `discussion_open_at`, `opinions_open_at` wird ignoriert und im Admin ausgeblendet.
2. **Gate:** Varianten `waiting` und `submit` entfernen; vor Start zeigt `/:slug/go` den Lock-Screen, danach erscheint das Gate nur bei Schreibversuchen (1-Klick-Passphrase oder Weg zu Join).
3. **Lock-Screen:** neue Ansicht mit Event-Frage, Datum/Countdown (DE/EN), Teilnahmestatus; im Event-Design, ohne Sim.
4. **Routen:** `/go` und hartkodiertes `/wedium/go` ersetzen durch `/:slug/go` (Slug per `useParams`); alte `/go`-Links leiten auf `/` bzw. die Landingpage um. Mail-Links (`?p=`, `?chat=`) bleiben gültig, da `/wedium/go` über die Slug-Route weiter funktioniert.
5. **Zahnrad:** `TTAccountMenu` auf `getDevicePassphrase`/`hasDevicePassphrase`/`loginToEvent` umstellen, altes E-Mail-Formular und alten Speicher-Key entfernen, Status-Kopfzeile ergänzen.
6. **Server:** Meinungsabgabe im echten Event erst ab `discussion_open_at`.
7. **Mails:** Formulierungen "Meinung schon jetzt abgeben" auf "Am … geht's los" ändern.
8. **Tests & Doku:** Gate-/Phasen-Tests anpassen (vor Start gesperrt, ab Start offen), Routen- und Login-Doku in `docs/` aktualisieren, Doku-Audit grün.

## Technische Details
- `useEventPhaseSettings.ts`: `EventPhase = 'prelaunch' | 'discussion'`.
- `src/lib/discussion/gate.ts`: `GateVariant = 'countdown' | 'login' | null`; Zweig `phase==='submission'` raus; `TTGateOverlay` kürzen, veralteten Text entfernen.
- `src/App.tsx`: `<Route path="/:slug/go">` mit Lookup in Event-Registry/`useAllEvents`; unbekannter Slug -> 404.
- `EventGo.tsx`: liest Slug aus Params, Sim-Fallback vor Start entfällt; `/aug-test`-Playground bleibt unberührt.
- Migration: Meinungs-RPC prüft `discussion_open_at`; Bestandsdaten unverändert.
- Sim bleibt nur auf `/` (Showcase) und Landingpage-Embeds.
