# Documentation rules and audit process

Goal: `docs/` always describes the **real, current** system so humans and LLMs can trust it.

## Rules
1. **Ist vor Soll.** `CURRENT_STATE.md` describes what runs today; target designs live in `ARCHITECTURE.md`/`EVENTS.md`/`ATPROTO.md` and are marked *Target*.
2. **Same change, same commit.** Any change to routes, tables, RPCs, edge functions, mails, cron, auth or event config updates the matching doc in the same commit.
3. **Evidence, not memory.** Every claim names a file, table or function that exists. No chat-only knowledge.
4. **Every DB table is documented** in `DATA_MODEL.md` with status: `active`, `legacy write path`, `archive candidate`.
5. **Legacy is labelled.** Deprecated tables/code carry a DB `COMMENT` or code comment *and* a doc entry with its replacement.
6. **No secrets, no IDs.** Never write keys, passwords, project refs or personal data into docs.
7. **English, concise.** One topic per file; link instead of duplicating.

## Audit process (run before every refactoring phase and every live event)
1. `bun scripts/docs-audit.ts` — fails if a DB table is missing from `DATA_MODEL.md` or a backticked repo path in `docs/` does not exist.
2. Manually check the diff since the last audit (`git log -- src supabase`) against `CURRENT_STATE.md`.
3. Grade each doc (current / drifting / stale) and fix stale ones before continuing.
4. Record date and result in the audit log below.

## Audit log
| Date | Result | Notes |
|---|---|---|
| 2026-12-02 | pass | Unified event tables introduced; DATA_MODEL.md added. |
| 2026-12-05 | pass | Shared event join without e-mail, contact channels documented. |
