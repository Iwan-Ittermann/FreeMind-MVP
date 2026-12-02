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

Today: `/admin`, `/aug-test/admin`, `/wedium/admin`, `/gutefrage/admin` are separate pages (to be merged, see REFACTORING.md).

## Adding an event (target flow)
1. Add an entry to `registry.ts`.
2. Add text tokens in its admin panel.
3. Add mail templates with its prefix; list automatic ones in the admin tracking list.
4. Run the pre-flight checklist (login, signup, DOI, late signup, mails, mobile).
