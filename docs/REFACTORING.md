# Refactoring roadmap

1. [x] Docs and `EventConfig` schema (incl. pluggable graph config).
2. [x] Remove dead legacy components (27 files, ~3,200 lines removed).
2b. [x] Document actual state (CURRENT_STATE.md).
3. [x] Master dashboard `/admin` + per-event `/admin/:slug` from shared components.
4. [ ] Pages/routes read the registry; graph layout via strategy registry.
5. [ ] Master key with per-event sub-IDs (auth migration).
6. [ ] Split monoliths: `TTHeader` and `TTSideTabs` modularized (2026-12-08); `Discussion` remains.

## Step 3a — Schema consolidation (2026-12-02) ✅
- Added `event_signups`, `event_participants`, `event_campaign_sends` with `event_slug`; backfilled and kept in sync by mirror triggers from legacy tables.
- `is_verified_participant()` now reads `event_participants` only.
- Event-function writers moved to unified tables on 2026-12-06; compatibility mirrors remain for old UI/RPC readers. See `docs/DATA_MODEL.md` and `docs/EDGE_FUNCTION_REFACTOR.md`.

## Phase 3 progress

- [x] Runtime phase hook renamed to `useEventPhaseSettings()`; `EventConfig` now means only the registry type.
- [x] Readers on unified tables: participant checks (`src/lib/verification.ts`, `src/hooks/useIsVerified.ts`) read `event_participants`; `gutefrage-stats` reads `event_signups`.
- [x] Master dashboard: `/admin` opens on an Events tab (`src/components/admin/EventsOverviewPanel.tsx`) with one tile per registry event, fed only by `event_*` tables.
- [x] Signup/confirm/admin/campaign/email-open functions use shared event storage; historic access fields are backfilled.
- [x] `/admin/:slug` embeds the existing tools with role-based access; legacy routes remain aliases until component cleanup.
- [x] Shared participant/mail administration (`EventUserManagement`, `EventMailOverview`) works for historic and native events, including legacy resend/ban/passphrase/IP actions and native resend/delete. Historic template/campaign/text/reporting tools remain embedded.

## Open steps (as of 2026-12-04)
1. [x] Create-event dialog in the master dashboard (instead of editing `registry.ts`).
2. [x] Edge-function writers write `event_*` tables directly (2026-12-06); historic ids, mail links and reporting preserved.
3. [x] Template, bulk-campaign, text, report and polarization tools live in `EventToolsPanel` (`src/lib/admin/event-tools.ts`); `Admin2`/`Admin3`/`GutefrageAdmin` removed, legacy admin routes redirect (2026-12-08).
4. [x] Mirrors removed and legacy signup/participant/campaign tables moved to the locked `legacy_archive` schema (2026-12-08); opt-in RPCs read `event_signups.prefs`.
5. [x] Discussion presentation, showcase sim and graph strategy read the shared config (landing pages stay hand-built); read-only event playback is deferred.
6. [x] Top-level auth concept decided and its core built: one passphrase per person, one account space per event, the device keeps the passphrase, logout forgets it everywhere (docs/LOGIN_CONCEPT.md).
   - [x] Shared join without e-mail + optional contact channels (e-mail live; Telegram/WhatsApp wait for connections).
   - [ ] Server-side HMAC derivation, silent login for sims, recovery instructions in `/faq` (standalone recall page retired), admin-issued test accounts.
7. [ ] Split monoliths: `TTHeader` and `TTSideTabs` modularized (2026-12-08); `Discussion` remains.

- Open points: [OPEN_POINTS.md](OPEN_POINTS.md)
