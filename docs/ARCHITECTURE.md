# Architecture

## Stack
React 18 + Vite + TypeScript + Tailwind, Framer Motion. Backend: Lovable Cloud (Postgres with RLS, edge functions in `supabase/functions`, realtime).

## Folders
- `src/pages` – route entry points (see `src/App.tsx`).
- `src/components/tt` – the discussion UI (header, side tabs, bottom panel, gates). Header menus and their controller live in `src/components/tt/header`; opinion/chat/stream panels and their controller live in `src/components/tt/panels`. Controllers stay mounted in the orchestrators across view switches.
- `src/components/graph`, `src/themes` – graph rendering (renderer per visual theme).
- `src/components/chat` – chat windows (desktop floating, mobile embedded).
- `src/lib` – pure logic (layout, replay timeline, ratings); tests live next to it (`*.test.ts`).
- `src/config/events` – registry and database-event merge, used by dashboards/shared join; discussion presentation and graph strategy resolution use the shared event context, with a standalone showcase-sim config. Actual state: see CURRENT_STATE.md.
- `supabase/functions` – mails, campaigns, sim replay, admin APIs. `_shared/` holds templates and helpers.
- `scripts/sim-timeline` – offline generators for simulation datasets.

## Core concepts
- **Opinion**: one per user per topic. **Opinion rating**: agree/disagree (Likert, 5 steps) toward another opinion.
- **Chat**: 1:1 between two opinions, public read-only for others. **Respect/understanding rating**: given inside a chat, independent of opinion rating.
- **Graph**: angle = clustered disagreement; radius = understanding received × disagreement (closer to center = better listener). Implementation: `src/lib/tt-layout.ts` (`calculateTTLayout`).
- **Simulation**: deterministic replay (`sim-replay` function) of datasets on isolated simulation topics; never triggers notifications.

## Layout and responsiveness
- One breakpoint: 1024px (`lg:`). Below it is mobile, at or above it is desktop.
- Mobile: full-screen graph, bottom tab bar (graph / opinions / chats), chat embedded in the bottom panel; graph shrinks when a panel is open; node labels hidden.
- Desktop: three columns (inline sidebars + graph), chats as floating windows, minimized chats stack bottom-left.
- Hard rule: nothing may overlap or leave the screen; bottom-zone elements use fixed slots.
- Graph edges and Stream spiral are hidden by default; dark theme is default; colors only via CSS tokens.

## Principles
- One renderer, many presentations (context + CSS tokens), never forked UIs.
- Deterministic, server-side event writing for anything shared across visitors.
- Text shown to users is translated (`t()`, DE/EN) or comes from scoped `app_settings` tokens.
