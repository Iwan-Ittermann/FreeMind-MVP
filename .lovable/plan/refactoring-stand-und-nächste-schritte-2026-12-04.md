# Refactoring – Stand und nächste Schritte

## Erledigt
- Doku-Grundgerüst, Regeln und automatischer Doku-Check
- 27 tote Dateien entfernt (~3.200 Zeilen)
- Ist-Zustand dokumentiert, Themes (Cosmic, Eye, Arcane, City) samt Learnings gesichert
- Gemeinsame Event-Tabellen für Anmeldungen, Teilnehmer und Mails (alte Tabellen werden automatisch gespiegelt)
- Namensdopplung aufgelöst; Teilnehmer-Prüfung liest die neuen Tabellen
- Master-Dashboard `/admin` mit Events-Kacheln, Reporting & Moderation bleibt
- Event-Dashboards `/admin/wedium`, `/admin/main` (August-Test), `/admin/gutefrage` mit allen alten Werkzeugen, ohne Passwort (Admin-Rolle)
- Speichern-Bestätigung bei Wedium-Vorlagen

## Noch offen (Vorschlag zur Reihenfolge)
1. **Neues Event anlegen** – Dialog im Master-Dashboard statt Code-Datei
2. **Schreibwege umstellen** – Anmeldung, Bestätigung, Kampagnen und Mail-Öffnungen schreiben direkt in die neuen Tabellen (je Funktion ein Schritt)
3. **Überflüssige Dashboard-Funktionen entfernen** – alte Werkzeuge durchgehen, Behaltenes in gemeinsame Bausteine überführen, alte Admin-Seiten abschalten
4. **Alte Tabellen stilllegen** – erst wenn nichts mehr darauf schreibt
5. **Seiten aus der Event-Beschreibung erzeugen** – Landingpage, Discussion, Sim, Graph-Layout pro Event
6. **Login-Konzept (Top-Level)** – ein Schlüssel pro Person, getrennte Identität pro Event; Wieder-Einloggen, Silent Login, Ausloggen, Testzugänge, Wechsel zwischen Events; AT-Protocol-tauglich
7. **Große Bausteine zerlegen** – Header, Seitentabs, Discussion

## Empfehlung
Als Nächstes 1 und 2 zusammen, da ein neues Event direkt auf den neuen Tabellen laufen soll.
