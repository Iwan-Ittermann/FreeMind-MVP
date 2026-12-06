# Freemind docs

Start here (humans and LLMs). Keep each file short and current; update docs in the same change as the code.

| File | Covers |
|---|---|
| [CURRENT_STATE.md](CURRENT_STATE.md) | What is actually built today: routes, events, auth, data, sim, mail, debt (start here) |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System overview, folders, data flow, graph math |
| [EVENTS.md](EVENTS.md) | Event model, `EventConfig`, adding a new event, dashboards |
| [AUTH.md](AUTH.md) | Passphrase login, master key with per-event sub-IDs |
| [ATPROTO.md](ATPROTO.md) | Planned AT Protocol mirroring and how today's design prepares for it |
| [REFACTORING.md](REFACTORING.md) | Phased refactoring roadmap and status |
| [EDGE_FUNCTION_REFACTOR.md](EDGE_FUNCTION_REFACTOR.md) | Unified event writers, historic IDs, compatibility mirrors and verification |

Root `AGENTS.md` holds binding architecture rules; these docs explain them.

- [DOCS_RULES.md](DOCS_RULES.md) — rules and audit process that keep these docs current (run `bun scripts/docs-audit.ts`).
- [DATA_MODEL.md](DATA_MODEL.md) — every database table with its status (active / legacy / archive).

- [THEMES.md](THEMES.md) – preserved graph themes and their learnings.
