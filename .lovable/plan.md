# Anmeldung in der Event-Ansicht aufräumen

## Was ich gefunden habe

- `play` steht inzwischen auf „Live". Du bist angemeldet, aber noch kein Teilnehmer von `play` – deshalb erscheint der Hinweiskasten für Besucher ohne Zugang.
- Dieser Kasten kennt nur zwei Zustände („Teilnehmer" / „nicht Teilnehmer") und fragt nie, ob jemand schon angemeldet ist. Darum steht dort „Du hast bereits eine Passphrase?", obwohl das Gerät deine Passphrase längst kennt.
- Der Wedium-Link kommt daher, dass neue Events ohne eigenen Eintrag die Darstellung der Schau-Simulation erben, und in der ist der Wedium-Link fest hinterlegt.
- „Öffnen" ist der passwortgeschützte Testzugang aus der Wedium-Zeit. Er wird überall ohne Bedingung angezeigt (Hinweiskasten und Countdown-Bildschirm).
- Im Zahnrad-Menü wird „Du hast bereits eine Passphrase?" samt „Melde dich mit einer anderen Passphrase an …" immer gezeigt, auch neben „Abmelden".

## Zielverhalten

Ein Hinweiskasten, drei klare Zustände:

```text
Nicht angemeldet, Gerät kennt keine Passphrase
  -> „Jetzt teilnehmen" (führt zur Beitrittsseite dieses Events)
  -> „Du hast bereits eine Passphrase?" (öffnet die Anmeldung)

Gerät kennt die Passphrase, aber noch kein Teilnehmer dieses Events
  -> nur ein Knopf: „Jetzt teilnehmen" (ein Klick, keine erneute Eingabe)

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

1. Anmelde-Link pro Event: Der Kasten verweist immer auf die Beitrittsseite des eigenen Events (eigene Landingpage, sonst `/<slug>/join`). Der Wedium-Link bleibt nur bei Wedium selbst und in der Schau-Simulation.
2. Neue Events erben keine Wedium-Verweise mehr: Sie bekommen eine neutrale Standard-Darstellung statt der Simulation. Dabei prüfe ich, was sie sonst noch von dort übernehmen, und behebe das gleich mit (der offene Punkt „Wedium-Vererbung bei neuen Events").
3. „Öffnen" entfernen: Der Testzugang wird ein Merkmal in der Event-Beschreibung, nur bei Wedium eingeschaltet. In allen anderen Events verschwindet der Link aus Hinweiskasten und Countdown-Bildschirm.
4. Hinweiskasten auf die drei Zustände umbauen; der Ein-Klick-Beitritt nutzt die gemerkte Passphrase und den bestehenden Beitrittsweg (inklusive Meldung, wenn das Event geschlossen ist).
5. Zahnrad-Menü bereinigen: Passphrase-Eingabe nur für nicht Angemeldete, Text „Melde dich mit einer anderen Passphrase an …" entfällt in beiden Sprachen.
6. Prüfung im Browser auf `/play/go` (Tablet- und Handybreite): unangemeldet, angemeldet ohne Teilnahme → ein Klick → Meinungsfeld erscheint, Zahnrad in beiden Zuständen, Abmelden und Wiederanmelden mit anderer Passphrase. Gegenprobe auf `/wedium/go` und `/berlin/go`, dass dort nichts verloren geht.

## Technische Details

- Zustände als reine Funktion `registerPromptState({ signedIn, hasDevicePassphrase, isParticipant })` mit Test; `TTRegisterPrompt` und `TTAccountMenu` lesen beide daraus, damit sie sich nicht mehr widersprechen.
- `resolveDiscussionPresentation(slug)`: Registry-Event → dessen Konfiguration; natives Event → neutrale Darstellung ohne `links.partner`; kein Slug → `SHOWCASE_SIM` wie bisher.
- Neues Feature-Flag `demoAccess` in `src/config/events/types.ts`/`registry.ts` (nur Wedium); `TTRegisterPrompt`, `TTGateOverlay` und das Einhängen von `TTDemoAccessPanel` in `Discussion` hängen daran.
- Ein-Klick-Beitritt: `signupToEvent(slug)` mit gemerkter Passphrase, bei bereits bestehendem Konto `loginToEvent(slug)`; danach `is-verified` neu laden. Keine Änderung an Datenbank oder Beitrittsfunktion; die Sperren (Phase, Datumsfenster) bleiben serverseitig wie sie sind – Loophole-Checkliste gehe ich dabei durch.
- `tt.switchAccountHint` aus `de.json`/`en.json` entfernen; `passphraseSwitch`-Prop entfällt, wenn danach unbenutzt.
- `docs/EVENTS.md` und `AGENTS.md` (Regel zur Darstellung nativer Events) im selben Commit, `bun scripts/docs-audit.ts`.

## Optionale Ideen

- Beim ersten Öffnen eines neuen Events automatisch mit der gemerkten Passphrase anmelden, wenn dort schon ein Konto besteht (spart auch den einen Klick für Wiederkehrer).
