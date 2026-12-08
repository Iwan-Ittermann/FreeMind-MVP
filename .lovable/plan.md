# Gelbe Audit-Punkte abschliessen und AT-Protocol-Bereitschaft herstellen

## Ehrliche Einordnung
Die vier gelben Punkte lassen sich in einem Arbeitsschritt bündeln, jeweils mit eigenem Prüfschritt. Danach ist das Projekt **bereit für den Start** der AT-Integration, aber noch nicht umgestellt. Die AT-Anbindung selbst (Outbox, Zufallsverzögerung, Event-DIDs, PDS) ist ein eigener Meilenstein. Sie lässt sich erst bauen, wenn die Daten sauber sind. Das Playback bleibt pausiert (Wiedervorlage am 10. Dezember).

## Schritte (in dieser Reihenfolge)

1. **Prüfung vorab (nur lesen)**
   Alle RPCs, Funktionen, Trigger und Frontend-Reader auflisten, die noch Alttabellen nutzen (`signups`, `wedium_signups`, `gutefrage_signups`, `campaign_sends`, inklusive `_shared/campaigns.ts`). Das Ergebnis entscheidet, ob Schritt 2 vollständig oder nur teilweise in diesen Schritt passt.

2. **Alttabellen stilllegen**
   - Verbliebene Leser und Schreiber auf `event_*` umstellen.
   - Mirror-Trigger entfernen.
   - Alttabellen nicht löschen, sondern in ein Archiv umbenennen und für die App sperren, damit eine Rückkehr möglich bleibt.
   - Live-Prüfung: Wedium-Login, Mailversand als Vorschau, Admin-Zahlen.

3. **`Discussion.tsx` zerlegen**
   Floating-Chats, Dialoge, Walkthrough und Tour sowie das Einbinden des Graphen werden in Controller und Teilkomponenten ausgelagert, nach dem Muster von TTHeader und TTSideTabs. Aussehen und Bedienung bleiben gleich. Regressionstests und ein Browsercheck auf Desktop und Mobil gehören dazu.

4. **Passphrase vergessen und Test-Zugänge**
   - `/passphrase-vergessen`: Wer einen bestätigten Kontaktkanal hinterlegt hat, bekommt einen Magic Link und eine neue Passphrase über diesen Kanal. Die Antwort ist immer neutral, damit niemand herausfinden kann, ob ein Konto existiert. Es gibt ein Limit für Anfragen.
   - Im Admin unter `/admin/:slug` erzeugt ein Knopf einen Test-Zugang mit `is_test` für dieses Event.
   - Die Loophole-Checkliste wird durchgegangen.

5. **Theme und Tutorial pro Event**
   Die Einstellungen werden über den Event-Slug gespeichert, mit dem bisherigen globalen Wert als Rückfall. Danach entfällt der Warnhinweis.

6. **AT-Readiness-Gate (ohne Integration)**
   - Prüfen, dass jede öffentliche Identität eventlokal ist und dass Login-ID und Passphrase-HMAC nirgends in öffentlichen Daten auftauchen.
   - Eine Liste der Felder anlegen, die später veröffentlicht werden.
   - `docs/ATPROTO.md` bekommt eine Checkliste „bereit / offen“.

7. **Doku und Tests**
   `docs/` aktualisieren, `bun scripts/docs-audit.ts` muss grün sein, alle Tests laufen, ein Commit pro Schritt.

## Risiken
- Schritt 2 betrifft Live-Daten von Wedium. Deshalb wird archiviert statt gelöscht.
- Der Umfang übersteigt deutlich ein kleines Credit-Budget. Falls nötig, stoppe ich nach Schritt 2 oder 3 mit grünem Stand.

## Danach (eigener Meilenstein)
AT-Integration: private Outbox, dauerhafte Zufallsverzögerung, gemischte Batches, DIDs pro Event, PDS-Wahl, Sicherheitstests zur Verknüpfbarkeit.
