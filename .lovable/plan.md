# Offene Punkte festhalten und AT-Protocol-Bereitschaft

## Kurze Antwort
Noch nicht ganz. Die Aufräumarbeit ist fast fertig. Vor der Umstellung auf das AT Protocol fehlen aber noch vier Entscheidungen von dir und ein Sicherheitstest. Erst danach sollten wir bauen.

## Was ich anlege
Neue Datei `docs/OPEN_POINTS.md` (verlinkt aus `docs/REFACTORING.md` und `roadmap.md`) mit zwei Teilen:

**A. Rest-Aufräumarbeit (blockiert den AT-Wechsel nicht)**
1. Passphrase zurücksetzen bei neuen Events: neue Passphrase an die bestätigte Adresse, die alte wird ungültig. Wartet auf deine Freigabe.
2. Knopf für Test-Zugänge in `/admin/:slug`.
3. Theme und Tutorial pro Event (Tutorial braucht eine Tabellenänderung).
4. Playback beendeter Events (Wiedervorlage 10. Dezember).
5. Eine Testdatei läuft im Testprogramm nicht an (technisch, kein Fehler in der App).

**B. Voraussetzungen für den AT-Protocol-Wechsel**
1. Entscheidungen von dir:
   - Wird nur die Veröffentlichung nach außen verzögert oder auch die Anzeige in freemind?
   - Regel für Freigabe und Mischen (Zeitfenster, Mindestgröße einer Gruppe).
   - Erster Partner bzw. erster Space.
   - Wer hostet die Accounts (eigener PDS oder fremder)?
2. Sicherheitsprüfung vor dem Bau: Lässt sich über öffentliche Kennungen, Texte, Zeitpunkte oder DID-Daten erkennen, dass dieselbe Person in zwei Events geschrieben hat? Getestet bei wenig und viel Betrieb.
3. Technische Grundlage: private Warteschlange (Outbox) mit festem Zufallsverzug, gemischte Veröffentlichung in Gruppen, Schutz vor doppelten Wiederholungen, eigenes Datenformat, Test mit einer zweiten App.

## Technische Details
- Nur Doku-Änderung: neue Datei, Links in `docs/REFACTORING.md`, `roadmap.md` gekürzt auf Verweis; `bun scripts/docs-audit.ts` muss grün bleiben. Kein Code, keine Datenbank.
