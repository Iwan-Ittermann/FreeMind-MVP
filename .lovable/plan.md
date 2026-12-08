# Gelbe Punkte abhaken und aufräumen

## Was wegfällt
- **Schwebende Chats** (Desktop-Fenster). Fremde Chats lesen öffnet sich künftig in der Chat-Leiste, wie eigene Chats.
- **/test** (alte Testdiskussion), Aufruf leitet auf `/` um.
- **/sim** (alte Sim-Seite), Aufruf leitet auf `/go` um. Die Vorschau unter `/go` und der Replay-Ablauf bleiben unverändert.

## Gelbe Punkte
1. **Diskussionsseite fertig zerlegen**: Tour und Hilfe-Dialog in eigene Bausteine, Graph-Einbindung in einen eigenen Container. Aussehen bleibt gleich.
2. **Passphrase vergessen**: Wer einen Kontaktkanal (E-Mail) bestätigt hat, kann sich die Passphrase erneut zuschicken lassen. Die Antwort ist immer gleich, egal ob es den Kontakt gibt (kein Ausspähen möglich). Wer keinen Kontakt hinterlegt hat, bekommt einen klaren Hinweis.
3. **Test-Zugang per Knopf** in `/admin/:slug`: erzeugt einen markierten Testzugang für dieses Event und zeigt die Passphrase einmal an.
4. **Theme und Tutorial pro Event**: Einstellungen werden pro Event gespeichert, alte globale Werte dienen als Vorgabe. Warnhinweis entfällt.
5. **AT-Protocol-Bereitschaft prüfen**: Checkliste in `docs/ATPROTO.md` gegen den Ist-Stand abgleichen und Lücken auflisten. Keine Umstellung.

Playback bleibt für den 10. Dezember vorgemerkt.

## Technische Details
- Löschen: `FloatingChatManager.tsx`, `FloatingChatWindow.tsx`, `SimPage`; `Discussion.tsx` ruft für Kanten `TTChatsPanel`/`EmbeddedChatView` read-only (`sourceOpinionId`) auf. Ungenutzte i18n-Schlüssel und Modus `test` entfernen.
- Recovery: Edge-Function über `contact_channels` (HMAC der Passphrase ist dort nicht umkehrbar, daher Suche über verschlüsselte Kontaktadresse plus Rate-Limit); Mail-Vorlage im Wedium-Layout, in Admin-Mailliste eintragen.
- Testzugang: admin-only Function, setzt `is_test`.
- Theme/Tutorial: `app_settings`-Schlüssel mit Event-Präfix, Fallback auf globalen Schlüssel.
- Tests für Recovery-Antwortgleichheit, Test-Flag und Settings-Fallback; Doku + `docs-audit` + AGENTS-Regel.
