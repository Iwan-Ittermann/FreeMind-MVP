# Login concept (draft, 2026-12-04)

Status: **partly implemented**. Device memory, event account spaces, logout-everywhere, contact-free join and optional e-mail channels are live. Server-side HMAC derivation and cross-event recovery remain target; historic recall stays available.

## Starting point (as built)
- `src/lib/passphrase.ts` maps one passphrase to separate account spaces; pseudo-email derivation is not proof of cross-event unlinkability (see ATPROTO.md).
- New spaces use the event slug; historic Gutefrage and berlin still share `freemind`.

## Core model
```text
passphrase (one per person, only on the person's device / in mails)
   └─ per event: account = derive(passphrase, event_slug)   -> isolated user id
                  participation = event_participants(event_slug, user_id)
```
- Scope becomes the event slug (registry or `events` table). Legacy scopes stay: `berlin` (alias `main`)/`gutefrage` -> `freemind`, `wedium` -> `wedium`, so existing passphrases keep working.
- Derivation moves server-side (HMAC with a server secret) so a leaked pseudo-email list cannot be brute-forced offline. Legacy events keep the old derivation.
- Public event-local identities must not expose a global login identity. Optional `contact_channel_events` links exist privately for notifications; operator compromise and public text/timing remain risks.

## Flows
| Flow | Behaviour |
|---|---|
| Signup to new event X | Create/reuse and show passphrase -> participate without e-mail -> optionally choose/confirm a contact channel -> receive access link. Historic funnels keep their DOI-first flow. |
| Magic link `?p=` | Signs into event X only, strips the parameter. |
| Re-login | Passphrase field on every event discussion page; signs into that event's account. |
| Silent login | Only for the reopened archive playground; throwaway accounts, never counted, never upgraded to real participants. |
| Simulations | No login and no account at all: the visitor's posts stay in the browser tab's memory (`src/lib/demo-session.ts`) and vanish on reload. |
| Event switch | Homepage lists events; entering one derives that event's account from the passphrase kept on the device. |
| Logout | Sign out everywhere on this device and forget the passphrase. |
| Test accounts | Admin-issued test passphrases with `is_test`, excluded from stats in every event. |
| Recovery | Device (gear menu) or the first message in a contact channel; instructions in `/faq`. The standalone recall page was removed because the historic events ended. The unused historic resend API remains unchanged; no recovery guarantee. |
| Admin | Admin role on a normal account; admin pages never depend on an event passphrase. |

## AT Protocol
Target: an independent DID per person **and** event (see ATPROTO.md). Separate DIDs alone do not prevent inference from metadata, text or activity; no AT identity integration is implemented.

## Open questions
- Q1 decided 2026-12-04: one passphrase per person for all events (identities stay unlinkable per event).
- Q2 decided 2026-12-04: the device remembers the passphrase; switching events needs no re-entry.
- Q3 decided 2026-12-04: "log out" means everywhere on this device — it signs the person out and forgets the passphrase.

## As built (2026-12-04)
- `src/lib/device-passphrase.ts` keeps the passphrase on the device (localStorage key `freemind_device_passphrase`). This helper does not store an event history, but browser sessions/history and a compromised device can reveal participation.
- `src/lib/passphrase-login.ts` holds the four flows: `loginWithPassphrase`, `loginToEvent` (switch events without re-typing), `signupToEvent`, `logoutEverywhere`.
- `src/lib/passphrase.ts` and `supabase/functions/_shared/passphrase.ts` map a passphrase to one account space per event slug; `berlin` (alias `main`)/`gutefrage` keep the historic `freemind` space and `wedium` keeps `wedium`, so existing passphrases stay valid.
- UI: `src/components/EventAuthForm.tsx` + `src/hooks/useEventAuth.ts` are the shared login/signup block for new event pages. On the live events the gear-menu form (`AuthForm`) and the global `VerificationDialog` offer "continue with the remembered passphrase" above the manual field.
- Every logout path (`useAuth`, `TTHeader`, `TTGateOverlay`, `logoutEverywhere`) forgets the device passphrase.
- Tests: `src/lib/passphrase.test.ts`, `src/lib/device-passphrase.test.ts`, `src/lib/passphrase-login.test.ts`.

## Caveats
- Supabase keeps one session per browser tab: visiting another event shows the previous event's session until a new login happens.
- Derivation is still the client-side pseudo-e-mail, not the server-side HMAC above.
- `EventAuthForm` is mounted on `/:slug/join` for database events and can be embedded on their hand-built landing pages.

## Rules
Every implementation step runs the auth loophole checklist (memory) and updates AUTH.md / CURRENT_STATE.md.

## Login vs. contact (built 2026-12-05)
- Login is the passphrase only. Dashboard-created events join without e-mail: `/:slug/join` (`src/pages/EventJoin.tsx`) -> `EventAuthForm` -> `event-join` (`supabase/functions/event-join/index.ts`) creates the event-scoped account, records `event_signups` + `event_participants`, logs the IP, refuses draft/ended events and rate-limits per IP and event.
- After joining, `src/components/ContactChannelStep.tsx` asks how the person wants to hear from us: e-mail, Telegram, WhatsApp or not at all. Only e-mail is live (`LIVE_CHANNEL_KINDS`); Telegram and WhatsApp show as "soon" until their connections exist.
- `contact-channel` (`supabase/functions/contact-channel/index.ts`): `add` needs the signed-in event account plus its passphrase and sends `event-channel-confirm`; `confirm` (from `/:slug/confirm?c=`) is single-use and sends `event-access` with passphrase + one-click link `/:slug/confirm?p=` (stripped after login, `src/pages/EventConfirm.tsx`); also `list`, `remove`, admin `resend`.
- Messages carry only the event name and a link, never opinion texts (`supabase/functions/_shared/event-join.ts`).
- Caveat: `contact_channel_events` lets the operator (not the public) see that one channel follows several events; that is the price of per-event notices.
- `useEventAuth` only treats a session as signed in for the event whose account space it belongs to.
