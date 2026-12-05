# Nächster Schritt: Gemeinsame Anmeldung für neue Events

Laut vereinbarter Reihenfolge (Login-Konzept zuerst, alte Events bleiben unverändert) folgt jetzt die eine gemeinsame Anmeldung, die jedes neue Event ohne Codeänderung nutzen kann.

## Was du danach hast
- Ein neues Event (im Dashboard angelegt) kann auf seiner von dir gebauten Landingpage ein fertiges Anmeldeformular einbinden.
- Anmeldung → Bestätigungsmail → Klick → Zugang mit der persönlichen Passphrase (eine für alle Events, Identität je Event getrennt).
- Im Event-Dashboard `/admin/:slug` erscheinen diese Anmeldungen sofort (Anmeldungen, Bestätigt, Teilnehmend) inkl. Mail erneut senden.
- Wedium, August-Test und Gutefrage bleiben exakt wie sie sind.

## Schritte
1. Datenbank: `event_signups` um die fehlenden Felder ergänzen (Bestätigungs-Token, Ablauf, Sprache), damit neue Events nicht mehr auf Legacy-Tabellen angewiesen sind.
2. Eine gemeinsame Funktion `event-signup` (Anmeldung, Duplikatschutz, IP-Logging, Bestätigungsmail) und `event-confirm` (Token prüfen, Teilnehmer anlegen, Passphrase/Zugang ausstellen). Event-Slug wird serverseitig gegen `events` geprüft (nur aktive Events).
3. Eine gemeinsame Bestätigungsmail auf Basis des bestehenden Mail-Layouts, mit Frage/Datum aus den Texten des jeweiligen Events.
4. Bestätigungsseite `/:slug/confirm` als geteilte Seite, die den Zugangslink auslöst.
5. `EventAuthForm` an die neue Anmeldung anschließen, damit es als fertiger Baustein auf manuellen Landingpages montiert werden kann.
6. Event-Dashboard: Teilnehmer- und Mail-Tab für Datenbank-Events (Liste, erneut senden).
7. Tests (Duplikat, abgelaufenes Token, falscher Slug, Identitätstrennung), Doku (`EVENTS.md`, `LOGIN_CONCEPT.md`, `DATA_MODEL.md`, `REFACTORING.md`), Doku-Audit, Browser-Test mit einem Testevent, danach Testevent löschen.

## Bewusst nicht in diesem Schritt
- Umbau der alten Events auf die neuen Wege (später, eine Funktion pro Commit).
- Serverseitige HMAC-Ableitung der Event-Identität und `/passphrase-vergessen` (eigener Auth-Schritt danach).
- Landingpages (bleiben manuell).

## Technische Details
- Mail-Versand über die bestehende Transaktions-Mail-Infrastruktur; neue Vorlage in Admin-Template-Listen aufnehmen.
- Rate-Limit pro IP/Event, Idempotenz über (event_slug, email).
- Loophole-Checkliste vor Abschluss durchgehen (Token-Wiederverwendung, Draft-Events, fremder Slug).
