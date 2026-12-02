# AT Protocol (planned, not implemented)

Full concept: `/mnt/documents/freemind_atproto_bluesky_konzept.md` (Files).

- Model: one DID per person **per event** (event silos). Maps 1:1 to the per-event sub-ID from AUTH.md.
- Inside an event everything is public: opinions, chats, ratings. Across events nothing is linkable.
- Mirroring via outbox to an own PDS, custom lexicons, a feed generator per event; likes allowed, replies only from chat participants.
- Past events (e.g. Wedium) are not mirrored retroactively (no consent).
- Toggle: `features.atprotoMirror` in EventConfig.
