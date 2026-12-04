# Login concept (draft, 2026-12-04)

Status: **proposal**, not implemented. Decisions marked *open* wait for the product owner.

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
- Q3 Default logout: this event only, or everywhere on the device?

## Rules
Every implementation step runs the auth loophole checklist (memory) and updates AUTH.md / CURRENT_STATE.md.
