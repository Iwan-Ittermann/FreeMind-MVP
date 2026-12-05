# Nächster Schritt: Gemeinsame Anmeldung für neue Events – Login ohne E-Mail, Kontakt frei wählbar

Alte Events (Wedium, August-Test, Gutefrage) bleiben unverändert.

## Grundprinzip: Login und Kontakt getrennt
- **Login** = nur die Passphrase. Keine E-Mail oder Nummer nötig.
- **Kontakt** = freiwilliger Kanal (E-Mail, Telegram, WhatsApp oder keiner), jederzeit änderbar oder löschbar.
- Kanäle hängen am Master-Key, nie an einer Event-Identität. Nachrichten enthalten keine Meinungstexte, nur „Neue Antwort in Event X“ und einen Link.

## User-Flow
```text
Teilnehmen -> Passphrase wird erstellt -> Passphrase anzeigen (kopieren / .txt / Gerät merkt sie)
  -> "Wie willst du von uns hören?"  E-Mail | Telegram | WhatsApp | Gar nicht
  -> Kanal bestätigen (E-Mail-Link / Bot starten / WhatsApp-Code)
  -> Über den Kanal: Passphrase + Magic Link, später Erinnerungen
```
Mit „Gar nicht“ ist man sofort drin; der Kanal lässt sich später im Profil ergänzen.

## Schritte
1. Datenbank: `event_signups` für Anmeldungen ohne E-Mail öffnen; neue Tabelle `contact_channels` (Art, verschlüsselte Adresse/Chat-ID, bestätigt, abgemeldet) am Master-Key, nicht an der Event-Identität.
2. Funktion `event-join`: Passphrase erzeugen, Event-Identität anlegen, IP loggen, Slug gegen aktive Events prüfen.
3. Funktion `contact-channel`: Kanal hinzufügen, bestätigen, löschen; ein gemeinsamer Versanddienst `notify` wählt den Kanal.
4. Kanäle in dieser Reihenfolge: **E-Mail** (bestehende Mail-Infrastruktur), **Telegram** (Bot über einmaligen Startlink; wir sehen nur eine Chat-ID), **WhatsApp** (braucht Telefonnummer, ein Anbieter-Konto und kostet pro Nachricht; Hinweis für Nutzer, dass das weniger anonym ist).
5. Geteilte Seiten/Bausteine: `EventAuthForm` mit dem neuen Ablauf, Kanal-Auswahl, Bestätigungsseite `/:slug/confirm`.
6. Event-Dashboard: Teilnehmende inkl. Kanal-Art (ohne Adressen), Nachricht erneut senden.
7. Tests (ohne Kanal, Duplikat, abgelaufener Code, fremder Slug, Identitätstrennung, Kanal löschen), Doku, Doku-Audit, Browser-Test mit Testevent, danach aufräumen.

## Bewusst nicht in diesem Schritt
- Signal (keine offizielle Bot-Schnittstelle), Web-Push-Ausbau.
- Umbau alter Events, serverseitige HMAC-Ableitung, `/passphrase-vergessen`.
- Landingpages (bleiben manuell).

## Technische Details
- Telegram über den Telegram-Connector (Webhook für den Startlink). WhatsApp braucht ein eigenes Anbieter-Konto (z. B. Twilio oder Meta Cloud API); das richten wir mit dir ein, bevor der Kanal live geht.
- Adressen verschlüsselt gespeichert; Versand-Logs ohne Event-Bezug außer dem Event-Namen.
- Loophole-Checkliste vor Abschluss.
