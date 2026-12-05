# Nächster Refactoring-Schritt: Gemeinsame Anmeldung für neue Events (Login getrennt von Kontakt)

Laut vereinbarter Reihenfolge (Login-Konzept zuerst) folgt jetzt eine Anmeldung, die jedes neue Event ohne Codeänderung nutzt. Wedium, August-Test und Gutefrage bleiben unverändert.

## Grundprinzip
- **Login** = nur die Passphrase (eine für alle Events, Identität je Event getrennt, Gerät merkt sie).
- **Kontakt** = freiwilliger Kanal: E-Mail, Telegram, WhatsApp oder keiner. Jederzeit änderbar oder löschbar.
- Kanäle hängen am Master-Key, nie an einer Event-Identität. Nachrichten enthalten keine Meinungstexte, nur „Neue Antwort in Event X“ und einen Link.

## User-Flow
```text
Teilnehmen -> Passphrase erstellen -> Passphrase anzeigen (kopieren / .txt / Gerät merkt sie)
  -> "Wie willst du von uns hören?"  E-Mail | Telegram | WhatsApp | Gar nicht
  -> Kanal bestätigen (E-Mail-Link / Bot-Startlink / WhatsApp-Code)
  -> Über den Kanal: Passphrase + Magic Link, später Erinnerungen
```
Mit „Gar nicht“ ist man sofort drin. Den Kanal kann man später ergänzen.

## Was du danach hast
- Ein im Dashboard angelegtes Event kann auf deiner manuell gebauten Landingpage den fertigen Teilnehmen-Baustein einbinden.
- Im Event-Dashboard `/admin/:slug` siehst du Anmeldungen, Teilnehmende und die Kanal-Art (ohne Adressen). Nachrichten kannst du dort erneut senden.

## Schritte
1. **Datenbank:** `event_signups` für Anmeldungen ohne E-Mail öffnen und um Bestätigungs-Code, Ablauf und Sprache ergänzen. Neue Tabelle `contact_channels` (Art, verschlüsselte Adresse oder Chat-ID, bestätigt, abgemeldet) am Master-Key.
2. **`event-join`:** Passphrase erzeugen, Event-Identität und Teilnehmer anlegen, IP loggen. Der Slug wird serverseitig gegen aktive Events geprüft, Draft-Events sind gesperrt.
3. **`contact-channel` + gemeinsamer Versanddienst `notify`:** Kanal hinzufügen, bestätigen, löschen. Doppelte Anfragen bleiben ohne Wirkung, es gibt ein Rate-Limit pro IP und Event, und abgemeldete Kanäle werden respektiert.
4. **Kanäle in dieser Reihenfolge:**
   - **E-Mail** über die bestehende Mail-Infrastruktur, im gemeinsamen Mail-Layout, mit Frage und Datum aus den Texten des Events.
   - **Telegram:** Bot über einen einmaligen Startlink; wir sehen nur eine Chat-ID.
   - **WhatsApp:** braucht Telefonnummer, ein Anbieter-Konto und kostet pro Nachricht. Nutzer sehen einen Hinweis, dass das weniger anonym ist.
5. **Geteilte Seiten und Bausteine:** `EventAuthForm` mit dem neuen Ablauf, Kanal-Auswahl, Bestätigungsseite `/:slug/confirm`. Alle Texte auf DE/EN.
6. **Event-Dashboard:** Tabs für Teilnehmende und Nachrichten bei Datenbank-Events. Die neuen Vorlagen erscheinen in den Vorlagen- und Versandlisten des Admins.
7. **Absichern:** Tests für Anmeldung ohne Kanal, Duplikat, abgelaufenen Code, fremden oder Draft-Slug, Identitätstrennung und gelöschten Kanal. Dazu Loophole-Checkliste, Doku (`EVENTS.md`, `LOGIN_CONCEPT.md`, `DATA_MODEL.md`, `REFACTORING.md`), Doku-Audit und Browser-Test mit einem Testevent, das danach gelöscht wird.

## Bewusst nicht in diesem Schritt
- Signal (keine offizielle Bot-Schnittstelle), Ausbau von Web-Push.
- Umbau der alten Events auf die neuen Wege (später, eine Funktion pro Commit).
- Serverseitige HMAC-Ableitung der Event-Identität und `/passphrase-vergessen` (eigener Auth-Schritt).
- Landingpages (bleiben manuell).

## Technische Details
- Telegram läuft über den Telegram-Connector mit Webhook für den Startlink. WhatsApp braucht ein eigenes Anbieter-Konto (z. B. Twilio oder Meta Cloud API); das richten wir mit dir ein, bevor der Kanal live geht. Bis dahin ist WhatsApp ausgeblendet.
- Adressen werden verschlüsselt gespeichert. Versand-Logs ohne Event-Identität.
