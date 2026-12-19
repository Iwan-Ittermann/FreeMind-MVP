# Data model

Status legend: **active** · **compatibility mirror** (retained for old readers/RPCs) · **archive candidate** (unused, keep until exported).

## Unified event tables (new, 2026-12)
| Table | Status | Notes |
|---|---|---|
| event_signups | active | All signup/confirmation/admin functions write directly via `supabase/functions/_shared/event-store.ts`, scoped by event and historic source. Historic tokens/passphrases and resend timestamps are backfilled; RLS still restricts reads to admins. `legacy_id` remains the historic API id. Dashboard-created events use `event-join` (`legacy_table = 'native'`, `email` null, `language` de/en), never mirrored to old tables. `attribution` holds Gutefrage post_id/UTM/analytics_id; `prefs` holds main opt-ins. |
| event_participants | active | Verified participants per event. `is_verified_participant()` reads only this table. |
| event_campaign_sends | active | Campaign delivery and opening history, unique per event/campaign/signup. Service-only `record_event_campaign_delivery()` atomically inserts or updates the recipient without replacing existing IDs, timestamps or opening history. |
| events | active | Events created in the master dashboard; merged with the static registry (registry wins). Public reads allow only `preregistration`, `live` and `ended`; drafts and unknown phases are visible only to admins. Admin writes remain role-gated. `create_event_with_question` atomically creates a topic and draft event; config stores `topic_short_code` and `question`. |
| question_vote_rounds | active | Weekly vote on the next question; `ends_at` defaults to seven days after start and alone decides open/closed (no cron). The newest started round is the one shown on `/`. Public read, admin write. |
| question_vote_options | active | 2–4 questions per round in German and English. Public read, admin write. |
| question_votes | active | One row per vote with HMAC hashes of the IP and of its /24 (IPv6 /48) network, never the address itself; unique per round and IP hash. Service-only: read and written solely by the `question-vote` function. |

Migration path: edge functions now write unified tables. Temporary bidirectional mirrors keep old dashboards, preference RPCs and in-flight deployments compatible; recursion guards stop round trips. Signup deletion removes matching unified membership/delivery rows and mirrors the historic cascades. Mirrors were removed on 2026-12-08; the old tables live frozen in the locked `legacy_archive` schema for rollback only and are not part of `public`. Historic participant/campaign `signup_id` still references `event_signups.legacy_id`; native participation references `event_signups.id`.

## Archived in `legacy_archive` (frozen, no mirrors)
| Table | Replaced by |
|---|---|
| signups | event_signups (main) |
| wedium_signups | event_signups (wedium) |
| gutefrage_signups | event_signups (gutefrage) |
| verified_participants | event_participants (main) |
| wedium_verified_participants | event_participants (wedium) |
| campaign_sends | event_campaign_sends (main) |
| wedium_campaign_sends | event_campaign_sends (wedium) |
## Archive candidates
| Table | Notes |
|---|---|
| laws | Legacy legal-reference experiment. |
| test_diskussion_replies | Legacy /test-diskussion survey. |

## Discussion core (active)
| Table | Notes |
|---|---|
| topics | One per discussion; historic events select `short_code` via app_settings, native events via `events.config.topic_short_code`. |
| opinions | One per user per topic. |
| opinion_ratings | Opinion-difference ratings (independent from respect). |
| rating_events | Time-weighted understanding/difference events. |
| chats | Opinion pairs. |
| chat_messages | Messages, soft-deletable. |
| chat_message_reactions | Message reactions. |
| chat_ratings | Respect/empathy ratings per chat. |
| chat_requests | Chat request edges. |
| user_blocks | Reversible blocks. |
| fake_nodes | Seeded nodes mirrored into opinions. |
| archive_results | Final ranking snapshots. |
| polarization_responses | Pre/post warmth thermometer. |

## Simulation
| Table | Notes |
|---|---|
| sim_personas | Replay personas per slot range. |
| sim_state | Replay cursor and leases. |

## Moderation and legal
| Table | Notes |
|---|---|
| reports | Content reports. |
| report_ips | Reporter/reported IPs (admin RPC only). |
| opinion_ips | Opinion author IPs. |
| court_cases | Legal case tracking. |
| audit_logs | Admin action log. |
| banned_emails | Signup blocklist. |

## Mail and notifications
| Table | Notes |
|---|---|
| email_templates | Editable templates. |
| email_send_log | Delivery log. |
| email_send_state | Queue throttle state. |
| email_unsubscribe_tokens | Unsubscribe links. |
| suppressed_emails | Bounces/complaints. |
| notifications | In-app notifications. |
| push_subscriptions | Web push endpoints. |
| push_prefs | Push preferences. |
| daily_reports | Daily brief content. |

## Config and content
| Table | Notes |
|---|---|
| app_settings | Event tokens and phase settings. Appearance defaults use `active_theme` / `active_background`; `<slug>_theme` / `<slug>_background` override them per event, with empty values meaning inherit. Public read, admin-only insert/update. |
| faq_items | FAQ (legacy, no longer read by `/faq`). |
| question_submissions | Submitted questions. |
| tutorial_steps | Active. Shared defaults (`event_slug` empty) and per-event graph-guide overrides keyed by scope/order; DE/EN text and active/highlight fields; admin writes only. |
| tutorial_settings | Active. Detailed onboarding/chat overrides keyed by event scope, type, step and language; empty scope retains shared defaults; admin writes only. |
| user_roles | Roles (admin/moderator/user). |
| wedium_campaign_sends | see legacy |
| gutefrage_signups | see legacy |

## Contact channels (2026-12-05)
| Table | Status | Purpose |
|---|---|---|
| contact_channels | active | Optional contact per person: `kind` email/telegram/whatsapp, keyed by `master_key_hash` (HMAC of the passphrase, never an event identity). `address_enc` AES-GCM, `address_hash` for dedupe, single-use `confirm_token_hash`, `pending_access_enc` holds the passphrase encrypted only until the access mail is sent. Service role only. |
| contact_channel_events | active | Which events a channel gets notices for (`event_signup_id`). Server-side link only; admins read channel kinds via `event_signup_channel_kinds()`, never addresses. |

## AT Protocol add-on (2026-12-08, nothing published)
| Table | Status | Purpose |
|---|---|---|
| atproto_identities | active | Event-local public identity (`event_slug`, opaque `internal_ref`, `did`/`handle`, later `key_ref`). Service role only. Explicit PDS tests use reserved scope `atproto-test`; no credentials are stored. |
| atproto_batches | foundation | Mixed publication groups with item/identity counts and rounded timestamp. Service role only. |
| atproto_outbox | foundation | Private queue: `record_kind`, `source_id`, `payload`, `release_after`/`release_deadline`, unique `idempotency_key`. Service role only; gated by `app_settings.atproto_enabled` (default `false`). |

## Footer contact (2026-12-16)
| Table | Status | Purpose |
|---|---|---|
| contact_submissions | active | Private email/message/language, newsletter interest, created timestamp and IP HMAC for abuse limits. Email-only newsletter requests set newsletter=true with a server-supplied message marker; historic contact requests remain preserved. Admin-only SELECT; service-only writes via `submit_contact`. No event identity links. |

`submit_contact(text,text,boolean,text,text)` is service-role-only and serializes submissions per IP HMAC before enforcing a maximum of three per hour. No automatic newsletter sending or confirmed marketing subscription is implemented.
