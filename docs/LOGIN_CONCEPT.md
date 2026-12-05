# Login concept (draft, 2026-12-04)

Status: **partly implemented**. The device-kept passphrase, one account space per event and logout-everywhere are live; server-side HMAC derivation, the mail flows and the recovery page below are still proposal.

## Starting point (as built)
- `src/lib/passphrase.ts` already maps one passphrase to a different account per scope (`<words>@freemind.local`, `<words>@wedium.local`). That is the "master key with per-event sub-ID" model in small: same words, unlinkable accounts.
- Two scopes are hardcoded; Gutefrage and main share `freemind`.

## Core model
```text
passphrase (one per person, only on the person's device / in mails)
   └─ per event: account = derive(passphrase, event_slug)   -> isolated user id
                  participation = event_participants(event_slug, user_id)
```
- Scope becomes the event slug (registry or `events` table). Legacy scopes stay: `main`/`gutefrage` -> `freemind`, `wedium` -> `wedium`, so existing passphrases keep working.
- Derivation moves server-side (HMAC with a server secret) so a leaked pseudo-email list cannot be brute-forced offline. Legacy events keep the old derivation.
- The database never stores a link between a person's events.

## Flows
| Flow | Behaviour |
|---|---|
| Signup to event X | E-mail -> confirmation mail -> welcome mail. New person: new passphrase. Already has one: mail says "use your existing passphrase" (Q1). |
| Magic link `?p=` | Signs into event X only, strips the parameter. |
| Re-login | Passphrase field on every event discussion page; signs into that event's account. |
| Silent login | Only for simulations/playground; throwaway accounts flagged as sim, never counted, never upgraded to real participants. |
| Event switch | Homepage lists events; entering one derives that event's account from the passphrase kept on the device. |
| Logout | "Log out here" (this event) and "Log out everywhere on this device" (forget the passphrase). |
| Test accounts | Admin-issued test passphrases with `is_test`, excluded from stats in every event. |
| Recovery | `/passphrase-vergessen` per e-mail and event; resend only the welcome mail for that event. |
| Admin | Admin role on a normal account; admin pages never depend on an event passphrase. |

## AT Protocol
One DID per person **and** event (model 3, see ATPROTO.md) maps 1:1 onto the derived event account; nothing in this model links DIDs.

## Open questions
- Q1 decided 2026-12-04: one passphrase per person for all events (identities stay unlinkable per event).
- Q2 decided 2026-12-04: the device remembers the passphrase; switching events needs no re-entry.
- Q3 decided 2026-12-04: "log out" means everywhere on this device — it signs the person out and forgets the passphrase.

## As built (2026-12-04)
- `src/lib/device-passphrase.ts` keeps the passphrase on the device (localStorage key `freemind_device_passphrase`). Nothing else is stored there, so the device alone never reveals which events a person took part in.
- `src/lib/passphrase-login.ts` holds the four flows: `loginWithPassphrase`, `loginToEvent` (switch events without re-typing), `signupToEvent`, `logoutEverywhere`.
- `src/lib/passphrase.ts` and `supabase/functions/_shared/passphrase.ts` map a passphrase to one account space per event slug; `main`/`gutefrage` keep the historic `freemind` space and `wedium` keeps `wedium`, so existing passphrases stay valid.
- UI: `src/components/EventAuthForm.tsx` + `src/hooks/useEventAuth.ts` are the shared login/signup block for new event pages. On the live events the gear-menu form (`AuthForm`) and the global `VerificationDialog` offer "continue with the remembered passphrase" above the manual field.
- Every logout path (`useAuth`, `TTHeader`, `TTGateOverlay`, `logoutEverywhere`) forgets the device passphrase.
- Tests: `src/lib/passphrase.test.ts`, `src/lib/device-passphrase.test.ts`, `src/lib/passphrase-login.test.ts`.

## Caveats
- Supabase keeps one session per browser tab: visiting another event shows the previous event's session until a new login happens.
- Derivation is still the client-side pseudo-e-mail, not the server-side HMAC above.
- `EventAuthForm` is not mounted on a live page yet; it is the drop-in for the next event's landing page.

## Rules
Every implementation step runs the auth loophole checklist (memory) and updates AUTH.md / CURRENT_STATE.md.

## Login vs. contact (built 2026-12-05)
- Login is the passphrase only. Dashboard-created events join without e-mail: `/:slug/join` (`src/pages/EventJoin.tsx`) -> `EventAuthForm` -> `event-join` (`supabase/functions/event-join/index.ts`) creates the event-scoped account, records `event_signups` + `event_participants`, logs the IP, refuses draft/ended events and rate-limits per IP and event.
- After joining, `src/components/ContactChannelStep.tsx` asks how the person wants to hear from us: e-mail, Telegram, WhatsApp or not at all. Only e-mail is live (`LIVE_CHANNEL_KINDS`); Telegram and WhatsApp show as "soon" until their connections exist.
- `contact-channel` (`supabase/functions/contact-channel/index.ts`): `add` needs the signed-in event account plus its passphrase and sends `event-channel-confirm`; `confirm` (from `/:slug/confirm?c=`) is single-use and sends `event-access` with passphrase + one-click link `/:slug/confirm?p=` (stripped after login, `src/pages/EventConfirm.tsx`); also `list`, `remove`, admin `resend`.
- Messages carry only the event name and a link, never opinion texts (`supabase/functions/_shared/event-join.ts`).
- Caveat: `contact_channel_events` lets the operator (not the public) see that one channel follows several events; that is the price of per-event notices.
- `useEventAuth` only treats a session as signed in for the event whose account space it belongs to.
