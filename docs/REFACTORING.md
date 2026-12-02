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
