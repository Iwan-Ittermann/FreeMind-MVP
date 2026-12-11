# Event-Slug "main" vollständig in "berlin" umbenennen

## Ziel
Das Hauptevent heißt überall `berlin`: in Code, Konfiguration, Admin, Mails, Datenbankzeilen und Texteinstellungen. `main` bleibt nur als Weiterleitung für alte Links. Bestehende Passphrasen funktionieren weiter.

## Was sich für Nutzer ändert
- Diskussion: `/berlin/go`. `/go` und `/main/go` leiten weiter, inklusive `?p=` und `?chat=`.
- Admin: `/admin/berlin`. `/admin/main` und `/aug-test/admin` leiten weiter.
- Login: unverändert. Der Kontoraum bleibt `freemind`, nur der Slug zeigt jetzt darauf.

## Schritte
1. **Konfiguration und Frontend:** In der Registry wird `slug: 'main'` zu `'berlin'`, der Textbereich `main` zu `berlin` und die Admin-Route zu `/admin/berlin`. `eventSlugForPath` fällt künftig auf `berlin` zurück. Dazu kommen `EventTextScope`, `EventTextsEditor`, `event-tools`, `EventGo` (ohne Sonderfall) und die Weiterleitungen in `App.tsx`.
2. **Passphrase-Raum:** `LEGACY_SCOPES` bekommt `berlin: 'freemind'`. `main` bleibt als Alias, damit alte Sitzungen und Tests gültig bleiben.
3. **Backend-Funktionen:** `HistoricEvent` und `event-store.ts` werden auf `"berlin"` umgestellt, ebenso `signup-request`, `signup-confirm`, `send-campaign-emails`, `admin2-overview`, `admin3-overview`, `passphrase-recall`, `send-daily-brief`, `send-notification-digest`, `email-open`, `email-template-store` und `atproto-pds`. Danach werden die Funktionen neu ausgerollt.
4. **Datenmigration (eine Transaktion):**
   - `event_slug` wechselt von `main` auf `berlin` in `event_signups` (46), `event_participants` (38) und `event_campaign_sends` (146). Die übrigen Tabellen mit `event_slug` sind leer.
   - 4 `app_settings`-Schlüssel `main_*` werden zu `berlin_*` umbenannt.
   - Constraints, Defaults und Funktionen, die `'main'` enthalten, werden angepasst. Sie werden vor der Migration per Abfrage ermittelt.
5. **Tests:** `passphrase.test.ts`, `passphrase-login.test.ts`, `event-store.test.ts` und `event-stats.test.ts` werden angepasst. Neu kommt ein Test dazu, dass `berlin` und `main` denselben Kontoraum liefern.
6. **Doku und Regeln:** `docs/` und die Regel in AGENTS.md werden aktualisiert, danach läuft das Doku-Audit.

## Technische Details
- Reihenfolge: Erst wird die Migration vorbereitet. Dann gehen Code, Funktionen und Migration im selben Schritt live, damit Funktionen nie auf leere `main`-Zeilen treffen. Bis zum Ausrollen lesen alte Funktionen kurz noch `main`. Dieses Fenster liegt im Minutenbereich.
- Rückweg: Die Migration ist symmetrisch umkehrbar (`berlin` → `main`), Git-Rollback gilt für den Code.
- Nicht umbenannt werden historische Archivtabellen in `legacy_archive`, alte Migrationsdateien und der Kontoraum `freemind`.
