# Open points

Status: 2026-12-08. Documented only; part A is not scheduled for execution.

## A. Remaining cleanup (does not block AT Protocol)
1. Passphrase reset for native DB events: they store only a passphrase HMAC in `contact_channels`, so `passphrase-recall` cannot re-send it. Proposal: send a new passphrase to the confirmed address and invalidate the old one. Awaiting approval.
2. Test-account button in `/admin/:slug`.
3. Completed (2026-12-20): themes and the gear-menu text-box tutorial are event-scoped; the question-mark overlay stays global. See [EVENTS.md](EVENTS.md).
4. Playback of finished events (follow-up 2026-12-10).
5. `supabase/functions/_shared/event-join.test.ts` does not load under Vitest (https imports); app unaffected.
6. `faq_items` is no longer read: `/faq` renders the fixed bilingual list `faq.items` from the locale files (2026-12-12). Table kept untouched; drop or re-add an editor later.
7. The standalone passphrase recall page was removed (2026-12-16); device/contact-message instructions remain in `/faq`, and the unused historic resend API is unchanged.

## B. Prerequisites for the AT Protocol switch
Decisions:
- Only external publication is delayed; Freemind shows content immediately.
- Release/mixing (proposal, configurable per event): publish a batch once it holds at least 10 posts from at least 5 identities, no earlier than 6 h and no later than 48 h; random order inside the batch, timestamps rounded to the batch. Below the minimum, keep waiting instead of publishing.
- First partner/Space: a climate-change topic.
- Accounts run on an own PDS.

Before implementation:
- Security audit: can public IDs, text, timing or DID metadata link one person across events? Test under sparse and busy traffic.
- Foundation: private outbox with persistent random delay, batched mixed publication, idempotent retries, own lexicon, interoperability test with a second app.

See [ATPROTO.md](ATPROTO.md).
