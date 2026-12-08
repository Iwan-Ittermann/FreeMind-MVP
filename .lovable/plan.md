# Offene Punkte festhalten und AT-Protocol-Bereitschaft

## Kurze Antwort
Noch nicht ganz. Die Aufräumarbeit ist fast fertig. Vor der Umstellung auf das AT Protocol fehlen aber noch vier Entscheidungen von dir und ein Sicherheitstest. Erst danach sollten wir bauen.

## Was ich anlege
Neue Datei `docs/OPEN_POINTS.md` (verlinkt aus `docs/REFACTORING.md` und `roadmap.md`) mit zwei Teilen:

**A. Rest-Aufräumarbeit (nur dokumentiert, wird jetzt nicht ausgeführt; blockiert den AT-Wechsel nicht)**
1. Passphrase zurücksetzen bei neuen Events: neue Passphrase an die bestätigte Adresse, die alte wird ungültig. Wartet auf deine Freigabe.
2. Knopf für Test-Zugänge in `/admin/:slug`.
3. Theme und Tutorial pro Event (Tutorial braucht eine Tabellenänderung).
4. Playback beendeter Events (Wiedervorlage 10. Dezember).
5. Eine Testdatei läuft im Testprogramm nicht an (technisch, kein Fehler in der App).

**B. Voraussetzungen für den AT-Protocol-Wechsel**
1. Entscheidungen von dir:
   - Entschieden: Nur die Veröffentlichung nach außen wird verzögert; in freemind bleibt alles sofort sichtbar.
   - Vorschlag (flexibel, pro Event einstellbar): Beiträge sammeln, bis mindestens 10 aus mindestens 5 verschiedenen Identitäten vorliegen, frühestens nach 6 und spätestens nach 48 Stunden; Reihenfolge innerhalb der Gruppe zufällig, Zeitstempel auf die Gruppe gerundet. Unter der Mindestgröße wird weiter gewartet statt veröffentlicht.
   - Entschieden: Erster Partner bzw. erster Space mit einem Klimawandel-Thema.
   - Entschieden: Accounts laufen auf einem eigenen PDS.
2. Sicherheitsprüfung vor dem Bau: Lässt sich über öffentliche Kennungen, Texte, Zeitpunkte oder DID-Daten erkennen, dass dieselbe Person in zwei Events geschrieben hat? Getestet bei wenig und viel Betrieb.
3. Technische Grundlage: private Warteschlange (Outbox) mit festem Zufallsverzug, gemischte Veröffentlichung in Gruppen, Schutz vor doppelten Wiederholungen, eigenes Datenformat, Test mit einer zweiten App.

## Technische Details
- Nur Doku-Änderung: neue Datei, Links in `docs/REFACTORING.md`, `roadmap.md` gekürzt auf Verweis; `bun scripts/docs-audit.ts` muss grün bleiben. Kein Code, keine Datenbank.
