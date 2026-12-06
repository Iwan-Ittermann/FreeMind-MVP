# Events

Each live event can have its own landing page, user base, mails, simulation, UI presentation, graph algorithm and admin dashboard.

## EventConfig
Defined in `src/config/events/types.ts`, registered in `src/config/events/registry.ts`.

| Section | Purpose |
|---|---|
| `routes` | landing, discussion, confirm, admin |
| `textScope` | prefix of `app_settings` tokens (question, date) used by site and mails |
| `presentation` | UI variant of the shared discussion renderer |
| `graph` | layout algorithm, radius/angle formula, visuals, tuning |
| `simulation` | preview dataset and speed before start |
| `mail` | template prefix and campaign function |
| `features` | polarization poll, late signup, AT Protocol mirror |

## Graph algorithms
`graph.layoutAlgorithm` selects a strategy. Planned: `src/lib/graph-algorithms/<name>.ts`, each exporting the same signature as `calculateTTLayout`. The renderer only draws; geometry comes from the strategy. New algorithm = new file + registry entry; existing events are untouched.

## Dashboards (target)
- `/admin` – master: all events, status, signups, conversion, mail health.
- `/admin/:slug` – per event: participants, mails/resend, text tokens, survey stats. Same components for every event, parameterized by slug.

Today: `/admin/:slug` embeds the historic toolsets; component-level consolidation is still open (see REFACTORING.md). Historic aliases remain available.

## Adding an event
1. Create a draft in the master dashboard (stored in `events`, no code change).
2. Build its landing page manually and add text tokens in its admin panel.
3. Add mail templates with its prefix; list automatic ones in the admin tracking list.
4. Run the pre-flight checklist (login, signup, DOI, late signup, mails, mobile).

## Event dashboards (`/admin/:slug`)

- Each registry event has a `title` and an admin dashboard at `/admin/<slug>`. `main` is the August test (`/`, legacy admin `/aug-test/admin`).
- The default "Werkzeuge" tab embeds the full legacy toolset (`src/pages/Admin2.tsx`, `src/pages/Admin3.tsx`, `src/pages/GutefrageAdmin.tsx`) with `embedded`, so templates, campaign sends, resends, passphrases, bans and polarization stay available.
- `admin2-overview`, `admin3-overview` and `gutefrage-admin` accept either the legacy password or a signed-in user with the `admin` role (`supabase/functions/_shared/admin-role.ts`). IP reveal still requires the separate IP password.
- New events are created in the dashboard; historic events remain in `src/config/events/registry.ts`.

## Dashboard-created events
Admins create events in `/admin` → Events → "New event". They are stored in `public.events` (slug, title, phase, starts_at, ends_at, config) and merged with the static registry by `src/config/events/db-events.ts` (`useAllEvents`); a registry slug always wins. Only dashboard-created events can be deleted there (tile "Delete"); registry events are removed in code. Landing pages are always hand-built. New events start as `draft` with their own text scope and routes (`/<slug>`, `/admin/<slug>`); shared join/confirmation pages exist, while config-driven discussion/simulation wiring remains open.

## Joining dashboard-created events
Every dashboard event gets two shared pages: `/:slug/join` (neutral join form, embeddable as `EventAuthForm` on hand-built landing pages) and `/:slug/confirm` (contact confirmation and one-click login). Joining is open only in phases `preregistration` and `live`. Mails: `event-channel-confirm`, `event-access` (editable templates, tokens `{{eventTitle}}`, `{{eventQuestion}}`, `{{eventDate}}` from `<slug>_question_de` / `<slug>_date_de`). See `docs/LOGIN_CONCEPT.md`.
