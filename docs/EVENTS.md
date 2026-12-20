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

Today: `/admin/:slug` uses the shared participant/mail components below and still embeds historic template, campaign, text and reporting toolsets. Historic forwarding aliases have been removed; only unknown-path and unknown-discussion-slug fallbacks remain.

## Adding an event
1. Create a draft in the master dashboard (stored in `events`, no code change).
2. Build its landing page manually and add text tokens in its admin panel.
3. Add mail templates with its prefix; list automatic ones in the admin tracking list.
4. Run the pre-flight checklist (login, signup, DOI, late signup, mails, mobile).

## Event dashboards (`/admin/:slug`)

- Each registry event has a `title` and an admin dashboard at `/admin/<slug>`. `berlin` is the August pilot, with dashboard `/admin/berlin` and archive `/aug-test`.
- The default "Werkzeuge" tab renders `EventToolsPanel` from `src/lib/admin/event-tools.ts` (templates, bulk sends, event texts, Endspurt focus counts, legacy import, daily reports, polarization) via each event's admin function under the admin role. `Admin2`/`Admin3`/`GutefrageAdmin` were removed (2026-12-08); The old `/aug-test/admin`, `/wedium/admin`, `/gutefrage/admin` aliases have been removed; use `/admin/:slug` directly.
- "Anmeldungen" uses `src/components/admin/EventUserManagement.tsx` for every event: search/test filters, confirmation and participation, mail counts/details, resend and delete. Main/Wedium/Gutefrage keep their scoped resend/ban APIs; main/Wedium also retain passphrase and separately protected IP reveal. Native events can resend confirmation/access through `contact-channel` and delete their own signup through the admin-only `event-user-admin` function. Shared contact channels are never deleted with one event membership.
- "Mails" uses `src/components/admin/EventMailOverview.tsx` for unified campaign delivery/open counts.
- `admin2-overview`, `admin3-overview` and `gutefrage-admin` accept either the legacy password or a signed-in user with the `admin` role (`supabase/functions/_shared/admin-role.ts`). IP reveal still requires the separate IP password.
- New events are created in the dashboard; historic events remain in `src/config/events/registry.ts`.

## Dashboard-created events
Admins create events in `/admin` → Events → "New event". They are stored in `public.events` (slug, title, phase, starts_at, ends_at, config) and merged with the static registry by `src/config/events/db-events.ts` (`useAllEvents`); a registry slug always wins. Only dashboard-created events can be deleted there (tile "Delete"); registry events are removed in code. Landing pages are always hand-built. Phase and dates of a dashboard-created event are changed in `/admin/<slug>` (`EventControlPanel`, direct admin-only update of `public.events`; `draft` is admin-only, `preregistration` opens joining, `live` opens the discussion inside the date window, `ended` is read-only); registry events have no switch. New events start as `draft` with their own text scope and routes (`/<slug>`, `/admin/<slug>`); shared join/confirmation pages exist, while config-driven discussion/simulation wiring remains open.

## Joining dashboard-created events
Every dashboard event gets two shared pages: `/:slug/join` (neutral join form, embeddable as `EventAuthForm` on hand-built landing pages) and `/:slug/confirm` (contact confirmation and one-click login). Joining is open only in phases `preregistration` and `live`. Mails: `event-channel-confirm`, `event-access` (editable templates, tokens `{{eventTitle}}`, `{{eventQuestion}}`, `{{eventDate}}` from `<slug>_question_de` / `<slug>_date_de`). See `docs/LOGIN_CONCEPT.md`.

## Discussion presentation coupling

`Discussion` receives an event slug (`presentationSlug`) and resolves it through
`resolveDiscussionPresentation` (`src/contexts/DiscussionPresentationContext.tsx`).
Renderer components read `presentation`, `graph` and `links.partner` from that context; graph rings (`ringCount`), backdrop (`background`) and node look (`nodeStyle`) come from `useGraphVisuals()`.
Without a slug the standalone showcase simulation config (`src/config/simulation.ts`, slug
`showcase-sim`) is used; it is not an event. Graph layout strategies resolve through
`src/lib/graph-algorithms` (only `disagreement-polar` is implemented; others fall back).
`playback` on `EventConfig` is reserved for a planned read-only replay of ended events.

Theme and standard graph background are resolved by the router-aware `FreeMindThemeProvider`: `active_theme` / `active_background` supply the default, while `<slug>_theme` / `<slug>_background` override them for explicit event and event-admin paths. Empty or invalid event values inherit the default. `/admin` edits the defaults and `/admin/<slug>` edits one event; visitors have no theme/background control in the gear menu. Wedium keeps its dedicated ring presentation from `graph.visuals`.

## Start page: current question and weekly vote

- `/` (`src/pages/Landing.tsx`, sections in `src/components/landing/`) is not an event landing page. It shows the event named in `app_settings.featured_event_slug` as the current question (set in `/admin` → Wochenfrage); without that label it shows only the vote and never falls back to another event.
- "Mitmachen" resolves through `joinTarget()` in `src/lib/landing/featured.ts`: dashboard events → `/:slug/join`, hand-built events → their landing page, devices with a remembered passphrase → the discussion.
- The vote on the next question runs through the `question-vote` function (`state`, `vote`, admin-only `admin`). One vote per IP hash and round, enforced by the database; counts are returned only after the caller's own vote or once the round is over. The admin action adds votes per hour and the share of the busiest network as an abuse monitor.
- A finished round never creates an event by itself: `/admin` offers "Gewinner als Event anlegen", which opens the existing create dialog with the winning question prefilled.
- The archive list on `/` comes from `archivedEvents()`: ended dashboard events, registry events past their end date and the Berlin archive.
- `/2` (`src/pages/LandingClassic.tsx`) is the unlinked, noindex backup of the previous start page; pointing the `/` route at it restores the old page.
- Public subpages share `SiteShell` (header, footer, `.site-theme` tokens) with the start page. The old `/wedium` and `/gutefrage` landing routes/imports are commented out in `src/App.tsx`; their partner-look source pages remain unchanged for reference. Their explicit confirmation routes are removed and excluded from the shared confirmation route before processing tokens or passphrases. Discussion/admin routes, `/confirm` and confirmations for other events remain unchanged; historic mail senders and confirmation APIs are not removed by this UI change.
- Public subpages are bilingual (locale sections `howto`, `recall`, `faq`, `dailyReport`, `unsubscribe`, `legalPage`; parity test `src/i18n/locales.test.ts`). `/sogehts` reuses `start.how.*` for the four steps and circle rules, so it cannot drift from `/`. Subpage links to the current question use `currentQuestionTarget` (start page when none is labelled).


## Native event questions (2026-12-16)

`src/components/admin/CreateEventDialog.tsx` separates the event name from its discussion question. The admin-only `create_event_with_question` RPC creates a topic and a draft event atomically, validates dates, and stores `topic_short_code` and `question` in `events.config`. Duplicate slugs roll back both inserts. Vote winners prefill the question. Existing drafts without a binding are not backfilled automatically.

`src/config/events/db-events.ts` and `src/hooks/useAllEvents.ts` carry the native topic binding; they never inherit Wedium's topic key. `src/pages/EventGo.tsx` passes the native event into the shared discussion, including its dates and phase. Missing bindings show a notice, never a global question or simulation. Embedded historic demos keep their existing behavior. Landing pages remain manual.

The native question also feeds the featured start-page label and the event's Fake tool. Native participation uses `is_event_participant` for the signed-in user and specific event, without the historic admin bypass. `guard_native_event_write` blocks real opinion/chat/message writes outside the live date window or without membership, including direct table and security-definer RPC paths. Admin-created fake-node opinions are the narrowly scoped exception. Historical events keep their previous runtime.

The fake-opinion exception accepts either an authenticated admin or the internal `service_role` used by the admin-only `generate-fake-nodes` function. In both cases it requires a matching topic and derived fake user in `fake_nodes`; it does not bypass membership or dates for real opinions or chats. The migration contains six rollback-only database regression checks (two-opinion service batch, real membership denial, non-admin fake denial, admin fake update, closed-event fake allowance and closed-event real denial). The browser check `scripts/test-fake-node-guard.py` verifies existing two-node results on `/admin/play` and `/play/go`; `--generate` explicitly creates a new two-node batch.

Regression: `scripts/test-native-event.py` exercises the actual admin dialog, two topic bindings, duplicate rollback, anonymous denial, native draft/future/ended write denial and event-local membership rejection, then removes its created rows. Positive native participant posting is not covered by this check.

## Event discussion authentication and appearance

Native events use neutral configuration defaults. Registration prompts link to the current
event's landing/join page, never to Wedium. Signed-in or remembered visitors see the normal
opinion composer; its submit uses the existing server `event-join` flow before writing, so
phase/date restrictions remain enforced. No generic Auth signup is used for this path.
Native events also honor their polarization-poll feature flag rather than inheriting a historic survey.
The gear menu only offers passphrase login when signed out; account switching is logout
then login. Retired password test access and all Wedium registration links are removed.

Event creation offers Nebula, Signal, Gradient or the shared standard. Visitors can override
the selected theme per event on their device; see [Themes](THEMES.md).

## Per-event tutorials

`src/hooks/useTutorialScope.ts` uses the same explicit event-path resolver as themes. Both `tutorial_settings` and `tutorial_steps` keep empty-scope shared defaults; event overrides win by logical step key, including disabled steps. Queries and writes include the scope, and saving invalidates all affected tutorial readers.

The Tutorial tab in `/admin/:slug` uses `EventTutorialStepsPanel` for the text-box tutorial with Next buttons, restarted through the gear menu's Start guide action (`TTOnboardingTour`). It supports ordered DE/EN text, highlights, active switches, adding steps and restoring defaults. Only changed steps are written, so untouched defaults remain inherited. The question-mark explanatory overlay (`TTHelpOverlay`) remains global and uses shared translations, not event tutorial rows. The older detailed components are not mounted in the current discussion and are not offered by this event editor; their settings reader is scoped for compatibility. Only admins may write. No account or theme changes are involved. `TutorialProvider` and `ChatTutorialProvider` sit inside the existing router so every tutorial reader resolves the event consistently.
