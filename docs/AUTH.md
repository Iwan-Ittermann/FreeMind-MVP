# Auth

## Today (details: CURRENT_STATE.md)
Anonymous passphrase login. Signup → double opt-in → welcome mail with passphrase and direct link (`?p=<passphrase>`, consumed and stripped by `EventGo`). Simulation uses silent login only.

## Decision: master key with per-event sub-IDs
- The user keeps **one passphrase** across events.
- Per event an isolated identity is derived deterministically, e.g. `subId = HMAC-SHA256(passphrase, eventSlug)`.
- Only the sub-ID is stored per event. Without the passphrase, identities of different events cannot be linked (not even by the database).
- Existing event passphrases (e.g. Wedium) stay valid as that event's identity (backward compatible).

See LOGIN_CONCEPT.md for the full flow proposal.

## Open design points
- Derivation runs server-side in an auth function so the raw passphrase is never persisted.
- Recovery: losing the passphrase loses all event identities; the recall flow re-sends per event.
- Every change to login/gates follows the auth loophole checklist.
