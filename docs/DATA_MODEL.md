# Data model

Status legend: **active** · **legacy write path** (still written, mirrored into a unified table) · **archive candidate** (unused, keep until exported).

## Unified event tables (new, 2026-12)
| Table | Status | Notes |
|---|---|---|
| event_signups | active | One row per signup across events. Legacy events (main / wedium / gutefrage) are filled by mirror triggers; dashboard-created events are written directly by `event-join` (`legacy_table = 'native'`, `email` null because login never needs an e-mail, `language` de/en); `attribution` holds Gutefrage post_id/UTM, `prefs` holds main opt-ins. |
| event_participants | active | Verified participants per event. `is_verified_participant()` reads only this table. |
| event_campaign_sends | active (read) | Campaign sends with open tracking, per event. |
| events | active | Events created in the master dashboard; merged with the static registry (registry wins). Public read, admin write. |

Migration path: edge functions keep writing legacy tables → triggers `mirror_*` keep unified tables in sync → writers move to unified tables one by one → legacy tables retired (comment only, never dropped while the live app reads them).

## Legacy write paths
| Table | Replaced by |
|---|---|
| signups | event_signups (main) |
| wedium_signups | event_signups (wedium) |
| gutefrage_signups | event_signups (gutefrage) |
| verified_participants | event_participants (main) |
| wedium_verified_participants | event_participants (wedium) |
| campaign_sends | event_campaign_sends (main) |
| wedium_campaign_sends | event_campaign_sends (wedium) |
| wedium_signups | event_signups (wedium) |

## Archive candidates
| Table | Notes |
|---|---|
| laws | Legacy legal-reference experiment. |
| test_diskussion_replies | Legacy /test-diskussion survey. |

## Discussion core (active)
| Table | Notes |
|---|---|
| topics | One per discussion; `short_code` selects event via app_settings. |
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
| app_settings | Event tokens and phase settings. |
| faq_items | FAQ. |
| question_submissions | Submitted questions. |
| tutorial_steps | Tutorial steps. |
| tutorial_settings | Tutorial overrides. |
| user_roles | Roles (admin/moderator/user). |
| wedium_campaign_sends | see legacy |
| gutefrage_signups | see legacy |

## Contact channels (2026-12-05)
| Table | Status | Purpose |
|---|---|---|
| contact_channels | active | Optional contact per person: `kind` email/telegram/whatsapp, keyed by `master_key_hash` (HMAC of the passphrase, never an event identity). `address_enc` AES-GCM, `address_hash` for dedupe, single-use `confirm_token_hash`, `pending_access_enc` holds the passphrase encrypted only until the access mail is sent. Service role only. |
| contact_channel_events | active | Which events a channel gets notices for (`event_signup_id`). Server-side link only; admins read channel kinds via `event_signup_channel_kinds()`, never addresses. |
