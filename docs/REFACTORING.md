# Refactoring roadmap

1. [x] Docs and `EventConfig` schema (incl. pluggable graph config).
2. [ ] Remove dead legacy components (~2,500 lines, e.g. `FloatingChat`, `ChatsSidebar`, `OpinionsSidebar`, `MainMenu`, `SubmitOpinion*`).
3. [ ] Master dashboard `/admin` + per-event `/admin/:slug` from shared components.
4. [ ] Pages/routes read the registry; graph layout via strategy registry.
5. [ ] Master key with per-event sub-IDs (auth migration).
6. [ ] Split monoliths (`TTHeader`, `TTSideTabs`, `Discussion`).
