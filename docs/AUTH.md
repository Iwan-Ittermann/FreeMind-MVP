# Auth

## Today (details: CURRENT_STATE.md)
Passphrase login. Historic funnels: signup → double opt-in → welcome mail with passphrase and direct link (`?p=<passphrase>`, consumed and stripped by `EventGo`). New database events: create/show passphrase → participate without contact → optionally confirm a contact channel for access/reminder messages. Simulation uses silent login.

## Decision: master key with per-event sub-IDs (server-side derivation is target)
- The user keeps **one passphrase** across events.
- Per event an isolated identity is derived deterministically, e.g. `subId = HMAC-SHA256(passphrase, eventSlug)`.
- Event-local identities are the goal, not a proven absolute anonymity guarantee. Historic signup access data remains stored for compatibility; optional contact-channel membership links are visible internally. Public text/timing can still correlate identities; see ATPROTO.md.
- Existing event passphrases (e.g. Wedium) stay valid as that event's identity (backward compatible).

See LOGIN_CONCEPT.md for the full flow proposal.

## Device memory (implemented 2026-12-04)
- A successful login or signup remembers the passphrase on the device (`src/lib/device-passphrase.ts`, localStorage key `freemind_device_passphrase`). Only the passphrase is stored — never an event's user id.
- `loginToEvent(eventSlug)` signs the person into another event with that remembered passphrase, so switching events needs no re-typing. The account space is derived per event, so the same words never open another event's account.
- Logout always forgets the passphrase for every event at once (`logoutEverywhere`, also used by `useAuth`, `TTHeader`, `TTGateOverlay`).
- Shared UI: `src/components/EventAuthForm.tsx` + `src/hooks/useEventAuth.ts` for new event pages; the gear-menu `AuthForm` and the global `VerificationDialog` show "continue with the remembered passphrase".

## Open design points
- Derivation runs server-side in an auth function so the raw passphrase is never persisted.
- Recovery: losing the passphrase loses all event identities; the recall flow re-sends per event.
- Every change to login/gates follows the auth loophole checklist.
