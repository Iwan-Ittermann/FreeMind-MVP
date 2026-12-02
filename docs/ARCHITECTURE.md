# Architecture

## Stack
React 18 + Vite + TypeScript + Tailwind, Framer Motion. Backend: Lovable Cloud (Postgres with RLS, edge functions in `supabase/functions`, realtime).

## Folders
- `src/pages` – route entry points (see `src/App.tsx`).
- `src/components/tt` – the discussion UI (header, side tabs, bottom panel, gates).
- `src/components/graph`, `src/themes` – graph rendering (renderer per visual theme).
- `src/components/chat` – chat windows (desktop floating, mobile embedded).
- `src/lib` – pure logic (layout, replay timeline, ratings); tests live next to it (`*.test.ts`).
- `src/config/events` – declarative event registry (target, not wired yet). Actual state: see CURRENT_STATE.md.
- `supabase/functions` – mails, campaigns, sim replay, admin APIs. `_shared/` holds templates and helpers.
- `scripts/sim-timeline` – offline generators for simulation datasets.

## Core concepts
- **Opinion**: one per user per topic. **Opinion rating**: agree/disagree (Likert, 5 steps) toward another opinion.
- **Chat**: 1:1 between two opinions, public read-only for others. **Respect/understanding rating**: given inside a chat, independent of opinion rating.
- **Graph**: angle = clustered disagreement; radius = understanding received × disagreement (closer to center = better listener). Implementation: `src/lib/tt-layout.ts` (`calculateTTLayout`).
- **Simulation**: deterministic replay (`sim-replay` function) of datasets on isolated simulation topics; never triggers notifications.

## Principles
- One renderer, many presentations (context + CSS tokens), never forked UIs.
- Deterministic, server-side event writing for anything shared across visitors.
- Text shown to users is translated (`t()`, DE/EN) or comes from scoped `app_settings` tokens.
