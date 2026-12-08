# AT Protocol — Phase 0 security audit (2026-12-08)

Scope: can an outside observer link one person's content across events via Freemind or a future AT mirror?

## Findings
| # | Signal | State | Risk | Action |
|---|---|---|---|---|
| 1 | Login identity | Auth accounts are scoped per event (`passphraseToEmail(phrase, eventSlug)`), so `user_id` differs per event. | Low | Keep; never export `user_id`. |
| 2 | `opinions.user_id` / `created_at` | Visible opinions are readable by everyone, incl. per-event `user_id` and exact timestamps. | Medium: live Freemind view leaks exact timing, which AT delay cannot hide. | Exporter maps only to `atproto_identities`; document residual risk. Before pilot: review whether public opinion reads need `user_id`. |
| 3 | Chats, ratings | Readable only by participants/raters/admins (RLS). | Low | Exporter publishes only consented records. |
| 4 | Presence | Per-topic channel with per-event user IDs. | Low | Keep. |
| 5 | Device memory | One device holds the passphrase for several events. | Device compromise links events. | Documented; out of scope. |
| 6 | Exact text matching | Same text posted in two events stays linkable. | Unavoidable | Inform users in the consent text. |

## Residual risk
No absolute unlinkability: text, self-disclosure and exact Freemind timestamps remain. Sparse traffic is mitigated only by the minimum batch rule (hold instead of publish).

## Gate status
Phase 1 may start (internal only). Live publication (Phase 6) requires: finding 2 reviewed, consent text, dry run, owner approval.
