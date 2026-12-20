# Current state (as built, Dec 2026)

This describes what the code does **today**. Target designs live in EVENTS.md / AUTH.md and are marked as such.

## Routes (`src/App.tsx`)
| Route | Page | Purpose |
|---|---|---|
| `/` | Landing | Start page: idea, explainer graphic, embedded `/berlin/go?embed=1` sim iframe, current question (`featured_event_slug`), vote on the next question, uses, about, archive |
| `/2` | LandingClassic | Unlinked noindex backup of the previous start page |
| `/:slug/go` | EventGo (slug from params, unknown slug → `/`) | Event discussion: lock screen (countdown, join link) before `discussion_open_at`, then real topic; only `embed=1` shows the showcase sim |
| `/berlin/go` | EventGo | Berlin event (slug `berlin`, account space `freemind`) |
| `/aug-test` | Discussion(archive) | August pilot archive / silent playground |
| `/admin`, `/admin/:slug` | Admin, EventAdmin | Role-gated master and event dashboards |
| `/:slug/join`, `/:slug/confirm` | EventJoin, EventConfirm | Contact-free join and optional channel confirmation for database-created events; retired Wedium/Gutefrage confirmation slugs excluded |
| `/confirm`, `/unsubscribe`, `/legal`, `/faq`, `/sogehts`, `/bericht`, `/benachrichtigungen`, `/slide-assets` | misc | DOI, mail opt-out, legal, help, report, notification prefs, slide export (noindex) |

Legacy forwarding aliases (`/go`, `/sim`, `/test`, `/main/go`, `/admin/main` and old event-admin URLs) were removed. Only the wildcard unknown-path → `/` and unknown event discussion slug → `/` fallbacks remain. `/admin/main` now matches the ordinary role-gated `/admin/:slug` page, not an alias. The backup page's full-demo link uses `/berlin/go?embed=1` directly. Routing regression check: `scripts/test-retired-routes.py`.

The old `/wedium` and `/gutefrage` landing routes and imports are commented out in `src/App.tsx` for reference. Their source pages (`src/pages/Wedium.tsx`, `src/pages/Gutefrage.tsx`) are retained unchanged; visits now use the existing wildcard fallback to `/`. The explicit `/wedium/confirm` and `/gutefrage/confirm` routes are removed; `ActiveEventConfirm` excludes these slugs (case-insensitively) before mounting the shared confirmation page, so even token/passphrase links return to `/` without confirmation or login. Historic mail functions still generate these retired URLs; this UI retirement does not disable those server APIs. Discussion, admin, `/confirm`, other events' confirmations and `/2` are unchanged.

## Events today
The `events` table stores dashboard-created events; `useAllEvents()` merges them with the static registry (historic entries win). Landing pages remain hand-built. Historic event runtime is still the combination of:
- a `topics` row (identified by short code),
- `app_settings` keys read by `src/hooks/useEventPhaseSettings.ts` (`*_topic_short_code`, `discussion_open_at`, `discussion_end_at`, `archive_open`; `opinions_open_at` is no longer evaluated) → derived `EventPhase` = prelaunch | discussion; `submit_opinion` rejects real-topic opinions before `discussion_open_at`,
- scoped text tokens `main_* / wedium_* / gutefrage_*` (`useEventTexts.ts`),
- unified signup/participant/campaign tables keyed by `event_slug`; historic tables are frozen in the locked `legacy_archive` schema (no mirrors),
- its own edge functions (`signup-*`, `wedium-signup-*`, `gutefrage-*`) and campaign senders (`send-campaign-emails`, `wedium-campaign-emails`).

Runtime phase settings use `EventPhaseSettings`/`useEventPhaseSettings()`; `EventConfig` names only the declarative registry type in `src/config/events/types.ts`.

## Auth (actual)
- `src/lib/passphrase.ts`: a passphrase maps deterministically to a pseudo e-mail `<words.dotted>@<scope>.local` and a derived password; login = `signInWithPassword`. Whoever knows the passphrase owns the account (by design).
- Scopes: one account space per event slug; the events that started before the events table keep their historic names (`berlin` (alias `main`)/`gutefrage` → `freemind`, `wedium` → `wedium`), so their passphrases stay valid. Same passphrase ⇒ different accounts per space.
- Device memory (`src/lib/device-passphrase.ts`, key `freemind_device_passphrase`): a successful login or signup remembers the passphrase so switching events needs no re-entry, and every logout forgets it for all events at once. Flows live in `src/lib/passphrase-login.ts` (`loginWithPassphrase`, `loginToEvent`, `signupToEvent`, `logoutEverywhere`); the shared block for new event pages is `src/components/EventAuthForm.tsx` + `src/hooks/useEventAuth.ts`, and the gear-menu `AuthForm` plus the global `VerificationDialog` offer "continue with the remembered passphrase".
- Silent auth (`src/lib/silent-auth.ts`): creates a throwaway passphrase account on first contribution; used only for the reopened archive playground, never for real events or simulations.
- Demo session (`src/lib/demo-session.ts`): in every simulation (`Discussion` mode `sim`) the visitor's opinion, ratings and chats live in memory only — no account, no passphrase, no backend write, gone on reload. `useAuth` returns an in-memory demo user there; the write paths (`TTCenterCTA`, `TTBottomPanel`, `useOpinionRating`, `useChatSession`, `useChatMessages`) branch on `isDemoSession()`, and `useTopicData`/`useChatArrows`/`useTTChats` overlay the demo data on the public replay. Partners answer with ten rotating canned replies (`replay.cannedReplies`) and then rate the visitor.
- Historic real access: signup → DOI mail → welcome mail with passphrase + `?p=` link (EventGo signs in and strips it). New database events create/show the passphrase first and allow joining without contact; an optional confirmed e-mail channel can deliver access. Verified status gates participation.
- Admin: `user_roles` + `has_role`, server-side admin secret (`verify-admin-password`).

## Data core
`opinions` (one per user/topic), `opinion_ratings` / `opinion_pair_ratings` (Likert difference), `chats`, `chat_messages`, `chat_ratings` (respect/understanding, independent), `chat_requests`, `rating_events`, `notifications`, `polarization_responses`, moderation (`reports`, `court_cases`, soft-delete, `opinion_ips`).
Graph inputs come from RPCs (`get_topic_directed_pairs`, `get_topic_disagreement_pairs`, `get_time_weighted_ratings`, …); layout in `src/lib/tt-layout.ts`.

## Simulation
Datasets `_shared/sim-timeline.json` (AI) and `sim-august-timeline.json` (real August), generated by `scripts/sim-timeline/`. `sim-replay` writes backdated events in batches at 180× from a fixed epoch, catching up on page views (`sim_state` cursor/lease, `sim_personas`). Sim topics never notify. `sim-tick`, `sim-control`, `sandbox-bots` are helper/legacy controls. The start page embeds only the AI dataset, always interactive (`EventSimulationEmbed compact`), with the notice that posts are not saved.

## Mail
Queue: `enqueue_email` → `process-email-queue` (`email_send_log`, suppression, unsubscribe tokens). Templates in `_shared/transactional-email-templates` (Wedium layout) and DB `email_templates` (admin-editable). Scheduled senders run as managed HTTP schedules with `_shared/cron-auth.ts`. Wedium rules: see AGENTS.md (tracking list, reminders, Endspurt segment).

## Known debt
- Admin is unified: `/admin` plus `/admin/:slug` (EventToolsPanel, EventUserManagement); legacy admin pages removed 2026-12-08.
- Per-funnel public functions preserve historic behavior but now share event storage; preference RPCs read `event_signups.prefs`; no compatibility mirrors remain.
- Large files: Discussion (551) lines.
- Stream feature is commented out (re-enable via `TTHeader onOpenStream` in Discussion).

## Update 2026-12-02: unified event tables
Signups, verified participants and campaign sends exist in unified `event_*` tables. Since 2026-12-06, all historic signup/confirm/admin/campaign/tracking functions use `supabase/functions/_shared/event-store.ts`; bidirectional mirrors preserve old readers and rolling deployments. Historic API IDs remain `legacy_id`; native flows use `id`. Details: `docs/DATA_MODEL.md`, `docs/EDGE_FUNCTION_REFACTOR.md`.

## Admin

- `/admin` (role-gated via `user_roles`): only the Events tab and cross-event Reporting/moderation, so flags from all events are seen in one place. Topics, node deletion and the global database reset (`reset-database`) were removed 2026-12-08.
- `/admin/:slug` shows its key figures as a compact line above the tabs (no Overview tab). The Fake tab works on the event's single topic (`EventConfig.topicSettingKey` → `topics.short_code`) and generates N opinions via the admin-only `generate-fake-nodes` function (Lovable AI, max 50 per request), with manual add and per-node delete. The Endspurt focus block is shown disabled for now.
- `/admin/:slug` hosts event-scoped Theme and Tutorial tabs. The text-box tutorial restarted through the gear menu supports DE/EN text, highlights, additional steps, disabling and restoring defaults. The question-mark explanatory overlay remains global. Legacy detailed readers are scoped for compatibility but are not offered in the editor. Unchanged tutorial steps inherit shared defaults.
- `/admin/:slug` (`src/pages/EventAdmin.tsx`): overview and campaign stats use `event_*`. The shared `src/components/admin/EventUserManagement.tsx` provides search, test filtering, participant status, per-user mail history, resend/delete actions and (for historic events) bans, passphrase reveal and separately protected IP reveal. Native dashboard events use `event-user-admin` for admin-only deletion and `contact-channel` for confirmation/access resends; contact addresses stay hidden. The tools tab renders declarative `EventToolsPanel` entries for templates, campaign sending, texts and reporting; historic dashboard pages were removed.
- `/admin` also shows PDS health, version, global AT switch and outbox counts through `AtprotoStatusPanel` and the admin-only `atproto-pds` function. The identity-only test creates no content. The separate `run_test_batch` action creates five test identities and ten synthetic records, queues UUID source IDs, shuffles writes, reads back and deletes the records. Test records briefly become public; real event data is never read. Automatic publication remains off. See [ATPROTO.md](ATPROTO.md).

## Discussion UI modules (2026-12-08)
`src/components/tt/TTHeader.tsx` orchestrates the header and the menus in `src/components/tt/header`. `src/components/tt/TTSideTabs.tsx` orchestrates navigation and the opinion/chat/stream panels in `src/components/tt/panels`. Each keeps its controller mounted, preserving search, sort, expanded opinions, selected chats, notification preferences and the existing imperative handle. Views retain the existing markup, animations and translations; no auth, storage, rating or replay behavior changed.

- `Discussion.tsx` delegates gate rules to `src/lib/discussion/gate.ts` (tested), viewport lock to `useDiscussionViewportLock`, and the unverified register prompt to `components/tt/discussion/TTRegisterPrompt`.

## Cleanup 2026-12-08
- Floating desktop chat windows removed; clicking a graph edge opens that chat read-only in the chat side panel (`TTSideTabsHandle.openReadOnlyChat`).
- `/test` and `/sim` removed (no dedicated redirects); Discussion `mode="test"` removed. Tour state lives in `useDiscussionTour`.
- `passphrase-recall` searches confirmed signups of berlin, wedium and gutefrage. Native DB events store only a passphrase HMAC, so their passphrase cannot be re-sent; recovery there needs a reset flow.

## Gear menu (TTAccountMenu)
Status line (signed in · event / guest read-only); signed in: device passphrase with copy; guest with a remembered device passphrase: one-click `loginToEvent(slug)`; passphrase input via `loginWithPassphrase(…, slug)`; join link to the event landing.

## Footer contact and retired recall page (2026-12-16)
- `src/components/landing/FooterContactForm.tsx` is shared by `/` and `SiteShell`: narrow 240px email-only newsletter field, arrow submit, privacy link, inline success/error. Newsletter records interest only, not a confirmed subscription or an automatic send. The server accepts `purpose: newsletter`, supplies its own marker and stores newsletter=true; old contact requests remain compatible.
- `/legal` is the Impressum (no `/impressum` route). It explains newsletter data, admin-only access, owner notification, IP hashing and interest-only behavior in German. Footer and Impressum use `src/components/landing/ContactAddress.tsx` to show the supplied contact address as a JPG with generic alt text and no mailto link; this deters basic text scraping, not OCR.
- `supabase/functions/footer-contact/index.ts` validates on the server, rejects oversized requests, discards honeypots, and uses `submit_contact` to insert privately with an atomic limit of three submissions per IP HMAC per hour. No raw IP is stored. `notifyOwner` sends one plain-text notification to the project owner’s Lovable sign-in address; its hourly workspace limit may prevent a notification, but the saved request remains.
- `/admin` → Contact enquiries lists `contact_submissions` newest first in 20-row pages; only admins have SELECT access, only the service role can submit.
- `/passphrase-vergessen` and its source page were removed; footer/account-menu links were removed. The device and first-contact-message recovery instructions live in `/faq`. The unused historic `passphrase-recall` API is unchanged.
- Archive question labels now prefer the actual topic bound by each event’s topic setting, not mutable event text (`src/hooks/useFeaturedEvent.ts`, regression tests alongside it). Featured-question behavior is unchanged.

Newsletter check 2026-12-16: email-only submission saved and displayed successfully. Latest owner notification was not sent (`recipient_suppressed`: earlier bounce/spam); stored submissions remain available in admin. No suppression bypass was added.

## Native question binding (2026-12-16)
Dashboard creation now atomically creates its own topic with `create_event_with_question`. Event name and discussion question are separate; `events.config.topic_short_code` binds native discussions and Fake tools. Native `/:slug/go` uses the event dates/phase and never the global real-topic fallback. The featured label uses the native question. `is_event_participant` and `guard_native_event_write` enforce event-local participation. Existing unbound drafts remain unbound and show a notice; historic discussion resolution remains unchanged.
