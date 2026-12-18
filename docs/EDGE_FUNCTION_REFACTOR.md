# Event function storage refactor (2026-12-06)

## Current implementation
- `supabase/functions/_shared/event-store.ts` is the compatibility boundary for historic main/Wedium/Gutefrage funnels. It uses only `event_signups`, `event_participants`, `event_campaign_sends` and the service-only `record_event_campaign_delivery` RPC.
- Historic signup results alias `legacy_id` to `id`; filters use `legacy_id`. Stored participant and campaign signup references and mailed links retain their old values. Native joins continue using the canonical `id` and are excluded from historic queries by `legacy_table`.
- Attribution and opt-ins remain in `attribution`/`prefs`, projected as historic field names where needed. Confirmation/passphrase/resend fields were backfilled; neither credentials nor addresses are exposed to non-admin readers.
- Temporary bidirectional triggers keep old UI/preference RPCs and staggered function deployments compatible. They are not a second authoritative data model; remove them only after remaining readers migrate.

## Migrated functions
| Purpose | Functions |
|---|---|
| Historic signup and confirmation | signup-request, signup-confirm, wedium-signup-request, wedium-signup-confirm, gutefrage-signup-request, gutefrage-signup-confirm |
| Administration and recall | admin2-overview, admin3-overview, gutefrage-admin, passphrase-recall |
| Test access | Removed: the retired Wedium password/test-account endpoint no longer serves. |
| Campaigns and tracking | send-campaign-emails, wedium-campaign-emails, email-open |
| Reporting/notifications | send-daily-brief, send-notification-digest |

Reporting, moderation, templates, phase cutoffs, throttles, suppression, existing scopes and links stay available. No campaigns or daily schedules were enabled by this refactor.

## Shared user administration (2026-12-08)
- `src/components/admin/EventUserManagement.tsx` uses unified rows and `signupAccessId()` to keep historic `legacy_id` references separate from native `id` references.
- `contact-channel` admin resend now sends either a new confirmation (unconfirmed channel) or a fresh access mail (confirmed channel), without exposing addresses to the dashboard.
- `event-user-admin` is admin-only and deletes only native signups scoped by both event slug and canonical signup ID. It removes that event's account, membership, deliveries and channel link while preserving a contact channel used by other events.

## Security and verification
- All historic reads/updates/deletes include event and source filters; inserts force that scope server-side.
- Scheduled mail callers must supply the exact service credential or a credential validated by the managed cron helper; decoding an unsigned `service_role` claim is no longer accepted.
- `supabase/functions/_shared/event-store.test.ts` tests scope isolation, stable IDs, attribution/preferences, unchanged token refresh payloads, participant uniqueness, atomic delivery routing and forged schedule tokens.
- Integration verification and limitations are recorded in the documentation audit log.

## Remaining work
- Done 2026-12-08: preference RPCs moved, mirror triggers removed, legacy tables archived in `legacy_archive`.
- Move retained template, bulk-campaign, text and reporting admin tools into shared UI components; participant/mail management is now shared.