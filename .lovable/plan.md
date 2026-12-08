# AT-Protocol-Switch als Add-on (Weg 2)

## Grundprinzip: jederzeit zurück
- Freemind (Diskussion, Chats, Graph, Login) bleibt unverändert. AT Protocol ist nur ein zusätzlicher Ausgang nach außen.
- Keine bestehende Tabelle wird umgebaut. Alles AT-Bezogene liegt in neuen Tabellen (Präfix `atproto_`) und neuen Funktionen.
- Pro Event ein Schalter `features.atprotoMirror` (Standard: aus) plus ein globaler Not-Aus in den App-Einstellungen.
- Rückweg: Schalter aus → nichts geht mehr nach außen. Zusätzlich Git-Stand und tägliches Datenbank-Backup. Vor Phase 4 ein manueller Datenexport.
- Grenze: Was einmal öffentlich im AT-Netz steht, kann ein Rückweg nicht zurückholen (Kopien). Deshalb geht vor Phase 6 nichts live nach außen.

## Phase 0 – Sicherheitsprüfung (blockiert alles Weitere)
- Prüfen, ob öffentliche IDs, Hashes, Texte, Zeitstempel oder Profildaten in Freemind eine Person über Events verknüpfbar machen.
- Ergebnis als Bericht in `docs/ATPROTO_AUDIT.md`, mit Restrisiken. Fundstellen werden behoben, bevor Phase 1 startet.

## Phase 1 – Grundlage (nur intern, nichts öffentlich)
- Private Warteschlange `atproto_outbox`: neue Meinungen, Chatnachrichten und Bewertungen eines aktivierten Events werden per Trigger zusätzlich dort eingetragen. Freemind selbst schreibt wie bisher.
- Eventlokale öffentliche Identität `atproto_identities`: je Person und Event eine eigene, nicht ableitbare Identität (kein globaler Login-Bezug nach außen).
- Admin unter `/admin/:slug`: Schalter, Füllstand der Warteschlange, Not-Aus.

## Phase 2 – Sammeln und Mischen
- Regel pro Event einstellbar (Vorschlag): Gruppe ab 10 Beiträgen von 5 Identitäten, frühestens 6 h, spätestens 48 h; zufällige Reihenfolge, Zeitstempel auf die Gruppe gerundet; darunter weiter warten.
- Löschungen durch Moderation gehen sofort raus, ohne Verzögerung.
- Wiederholungen sind idempotent: ein Beitrag wird nie doppelt veröffentlicht.
- Trockenlauf: Gruppen werden gebildet und angezeigt, aber nicht veröffentlicht.

## Phase 3 – Eigenes Datenformat
- Eigene Freemind-Datenformate (Meinung, Chatnachricht, Bewertung, Diskussionsthema) in `docs/lexicons/`, versioniert.
- Test mit einer zweiten App: kann sie die Daten lesen?

## Phase 4 – Eigener PDS (Testbetrieb)
- Eigenen PDS-Server außerhalb dieser App aufsetzen (braucht einen Server/Anbieter und eine Domain; deine Entscheidung und Zugangsdaten nötig).
- Kontoanlage pro eventlokaler Identität, Schlüssel sicher verwahrt.
- Veröffentlichung zunächst nur mit Test-Accounts und einem Test-Event.

## Phase 5 – Klimawandel-Pilot vorbereiten
- Neues Event mit Klimawandel-Thema (Landingpage baust du wie immer manuell), Schalter an, zunächst Trockenlauf.
- Zustimmungstext bei der Anmeldung: Beiträge werden zeitverzögert öffentlich im AT-Netz gespiegelt. Ohne Zustimmung keine Spiegelung. Alte Events werden nie gespiegelt.

## Phase 6 – Live-Gang und Beobachtung
- Freigabe nur nach grünem Sicherheitsbericht, grünem Trockenlauf und deinem Ja.
- Beobachtung im Admin: veröffentlichte Gruppen, Fehler, Wartezeiten. Not-Aus jederzeit.
- Optional später: Bluesky-Ansicht/Feed oder Partner-Space als eigener Schritt.

## Technische Details
- Tabellen: `atproto_outbox` (status pending/batched/published/retracted, `release_after`, `batch_id`, `idempotency_key`), `atproto_batches`, `atproto_identities` (event_slug, verschlüsselte Schlüsselreferenz, DID). Nur `service_role`; RLS ohne Client-Policies.
- Trigger auf `event_*`-Tabellen fügen nur ein, wenn Event-Flag und globaler Schalter an sind und Zustimmung vorliegt; Fehler im Trigger dürfen Freemind-Schreibvorgänge nie blockieren (Ausnahme abfangen).
- Edge-Functions: `atproto-batcher` (Gruppenbildung, Zeitplan-Aufruf), `atproto-publisher` (schreibt in den PDS, idempotent), `atproto-retract` (Löschungen). Geplante Aufrufe über die bestehende authentifizierte Zeitplan-Mechanik.
- Rückbau: Flag aus genügt; komplette Entfernung = Trigger/Funktionen löschen, Tabellen ins `legacy_archive` verschieben, Git-Revert.
- Je Phase: Tests (Idempotenz, Mindestgruppe, keine Zeitstempel-Leaks, Not-Aus), Doku (`docs/ATPROTO.md`, `DATA_MODEL.md`), Doku-Audit grün, eigener Commit.
