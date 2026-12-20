# Documentation rules and audit process

Goal: `docs/` always describes the **real, current** system so humans and LLMs can trust it.

## Rules
1. **Ist vor Soll.** `CURRENT_STATE.md` describes what runs today; target designs live in `ARCHITECTURE.md`/`EVENTS.md`/`ATPROTO.md` and are marked *Target*.
2. **Same change, same commit.** Any change to routes, tables, RPCs, edge functions, mails, cron, auth or event config updates the matching doc in the same commit.
3. **Evidence, not memory.** Every claim names a file, table or function that exists. No chat-only knowledge.
4. **Every DB table is documented** in `DATA_MODEL.md` with status: `active`, `legacy write path`, `compatibility mirror`, `archive candidate`.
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
| 2026-12-06 | pass | 16 historic functions moved to unified storage; 92 Vitest + 6 Deno tests pass (1 pre-existing skip). Live test-user checks: all three dashboards, reporting, signup/retry, Wedium confirmation → login → membership → magic link, two campaign deliveries preserving IDs, old pixel opening, expired tokens and forged mail caller rejection. No browser runtime errors; build OK. Synthetic signup/account data removed; original event signup counts restored. Actual mailbox receipt was not verified. |
| 2026-12-08 | pass | Shared participant/mail administration for historic and native events. 95 Vitest + 6 focused Deno tests pass (1 pre-existing skip); docs audit and typecheck pass. Browser verified Wedium rows/mail details and native join without e-mail → admin visibility → deletion, with no browser errors and zero remaining test signup/participant/delivery rows. Forged admin deletion rejected with 403. Synthetic event/roles removed. Actual access-mail delivery was not triggered. |
| 2026-12-08 | pass | Legacy admin pages replaced by declarative `EventToolsPanel`; old admin routes redirect to `/admin/:slug`. Focused Vitest, docs audit and browser check of the tools tab. |
| 2026-12-08 | pass | Admin-only PDS status and content-free test client documented. Four Deno tests, 21 focused Vitest tests, typecheck, docs audit and signed-in browser status pass; forged caller gets 403. Live identity creation remains blocked by PDS 401 at invite creation; no account/content/outbox row created. |
| 2026-12-08 | pass | PDS admin secret corrected and generated test-handle length fixed. Five Deno tests pass; live invite creation, account creation, password sign-in and `getSession` succeed. One `atproto-test` identity exists, zero outbox rows, global publication switch remains `false`. |
| 2026-12-16 | pass | Router-aware per-event theme/background settings and shared admin panel documented. 23 focused Vitest tests and docs audit pass; browser verifies two events, fallback, realtime updates, no gear appearance control, mobile layout and unchanged start-page default. QA rows removed. |

### Documentation grading, 2026-12-06
| Document | Grade | Evidence / correction |
|---|---|---|
| CURRENT_STATE.md | current | Corrected events-table, shared-join, dashboard and writer status. |
| DATA_MODEL.md | current | Access fields, historic IDs, delivery RPC and temporary mirrors documented. |
| EDGE_FUNCTION_REFACTOR.md | current | Lists all 16 migrated functions, tests and remaining reader cleanup. |
| REFACTORING.md | current | Writer step complete; UI cleanup and mirror retirement still open. |
| EVENTS.md | current | Removed obsolete code-only creation claim; manual landings retained. |
| AUTH.md | current | Separates historic e-mail flow from contact-free joins and target HMAC. |
| LOGIN_CONCEPT.md | current | Corrected flow/logout and privacy claims to match implementation caveats. |
| ARCHITECTURE.md | current | Registry partly wired; graph strategy still target. |
| ATPROTO.md | current target | No AT changes; explicit inference/privacy limitations remain authoritative. |
| THEMES.md | current | Assets preserved; registry-wide theme selection marked target. |
| README.md | current | New storage-refactor document linked. |
| DOCS_RULES.md | current | Compatibility status and verification evidence recorded. |

### Documentation grading, 2026-12-08
| Document | Grade | Evidence / correction |
|---|---|---|
| CURRENT_STATE.md | current | Shared user administration and remaining embedded tools described as built. |
| EVENTS.md | current | Per-event actions, native deletion and contact privacy match the UI/functions. |
| REFACTORING.md | current | Participant/mail consolidation marked complete; remaining admin scope explicit. |
| EDGE_FUNCTION_REFACTOR.md | current | Native ID boundary, resend behavior and admin-only deletion documented. |
| DATA_MODEL.md | current | No schema change; unified tables and contact-channel model remain accurate. |
| AUTH.md / LOGIN_CONCEPT.md | current | Admin login and passphrase/contact model unchanged. |

### Documentation grading, UI split 2026-12-08
- ARCHITECTURE.md / CURRENT_STATE.md: current; header and side-tab controllers/panels documented, obsolete embedded-admin claim corrected.
- REFACTORING.md: current; header and tabs complete, Discussion decomposition remains open; presentation coupling marked built.
- EVENTS.md / DATA_MODEL.md / EDGE_FUNCTION_REFACTOR.md / AUTH.md / LOGIN_CONCEPT.md / THEMES.md: unchanged by this UI-only split.
- ATPROTO.md: unchanged target. README.md / DOCS_RULES.md: current for this change.
- Evidence: 86 frontend Vitest tests passed, one existing live test skipped. Signed-in test-user browser checks on desktop and 390×844: 29 opinions, persisted search, 53 public chats, opening/back, notification filters persisted and restored, menu switching; no page errors or horizontal overflow. Existing graph/stream tests pass. No mail sent or event records modified.

### Event login and personal themes, 2026-12-18
- 27 focused tests and docs audit pass; build log is green. Browser uses a temporary test admin, not the owner's account.
- Verified event creation with Gradient, remembered-passphrase participation and opinion write, signed-in menu, logout/relogin and switching between two test accounts, three themes on mobile and event-specific restoration. Berlin has no retired test link.
- Isolated events/topics/signups/accounts and temporary admin grant removed. Retired Wedium test endpoint deleted.
- Independent review found theme-driven Wedium branding; corrected and browser verified that Gradient on another event has no Wedium logo.

### Event tutorial completion, 2026-12-20
- Ten focused Vitest tests, docs audit and build log pass. Browser checks use a temporary test admin, not the owner's account.
- Verified two isolated events, German/English tutorial text, Next/final buttons, mobile 432×900 and desktop 1280×1800, disabled overrides, restore-default behavior and unchanged question-mark help in both events and play.
- Removed the two QA events, their topics/tutorial overrides and temporary admin role; queries confirm no remaining rows for those test identifiers. Shared tutorial defaults and play were not changed.
- Tutorial box moved above the opinion button to avoid overlap; missing help/settings translations added. Browser checks also logged unrelated 406 responses; their cause was not investigated in this tutorial completion.
