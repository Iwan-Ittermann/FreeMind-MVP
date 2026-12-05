# Refactoring roadmap

1. [x] Docs and `EventConfig` schema (incl. pluggable graph config).
2. [x] Remove dead legacy components (27 files, ~3,200 lines removed).
2b. [x] Document actual state (CURRENT_STATE.md).
3. [ ] Master dashboard `/admin` + per-event `/admin/:slug` from shared components.
4. [ ] Pages/routes read the registry; graph layout via strategy registry.
5. [ ] Master key with per-event sub-IDs (auth migration).
6. [ ] Split monoliths (`TTHeader`, `TTSideTabs`, `Discussion`).

## Step 3a — Schema consolidation (2026-12-02) ✅
- Added `event_signups`, `event_participants`, `event_campaign_sends` with `event_slug`; backfilled and kept in sync by mirror triggers from legacy tables.
- `is_verified_participant()` now reads `event_participants` only.
- Next: move edge-function writers to unified tables (one function per commit), then the unified admin `/admin/:slug` reads only unified tables; afterwards retire legacy tables by comment. See `docs/DATA_MODEL.md`.

## Phase 3 progress

- [x] Runtime phase hook renamed to `useEventPhaseSettings()`; `EventConfig` now means only the registry type.
- [x] Readers on unified tables: participant checks (`src/lib/verification.ts`, `src/hooks/useIsVerified.ts`) read `event_participants`; `gutefrage-stats` reads `event_signups`.
- [x] Master dashboard: `/admin` opens on an Events tab (`src/components/admin/EventsOverviewPanel.tsx`) with one tile per registry event, fed only by `event_*` tables.
- [ ] Writers (signup/confirm/campaign/email-open functions) still write legacy tables; switching them needs token/passphrase columns on `event_signups` first.
- [ ] Per-event dashboards still live on their legacy routes.

## Open steps (as of 2026-12-04)
1. [x] Create-event dialog in the master dashboard (instead of editing `registry.ts`).
2. [ ] Edge-function writers write `event_*` tables directly (one function per commit).
3. [ ] Remove superfluous legacy dashboard tools; move kept tools into shared admin components; retire legacy admin routes.
4. [ ] Retire legacy signup/participant/campaign tables once nothing writes them.
5. [ ] Discussion, sim and graph strategy read the event config (landing pages stay hand-built).
6. [x] Top-level auth concept decided and its core built: one passphrase per person, one account space per event, the device keeps the passphrase, logout forgets it everywhere (docs/LOGIN_CONCEPT.md).
   - [x] Shared join without e-mail + optional contact channels (e-mail live; Telegram/WhatsApp wait for connections).
   - [ ] Server-side HMAC derivation, silent login for sims, `/passphrase-vergessen` recovery flow, admin-issued test accounts.
7. [ ] Split monoliths (`TTHeader`, `TTSideTabs`, `Discussion`).
