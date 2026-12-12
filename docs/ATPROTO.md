# AT Protocol — Add-on in progress (nothing published)

Updated 2026-12-08. Full German concept (Files): `/mnt/documents/freemind_atproto_bluesky_konzept_v2.md`; v1 is historical. The private outbox foundation and an admin-only PDS test client exist; no Freemind content export, Spaces adapter or timing protection is active.

## Product requirements

- Opinions, chats and ratings are public; chats are not PMs or “intimate” conversations.
- One cross-event login, separate public identity per person and event. External observers must not be able to associate a person's opinions across events, including through hashes, IDs and firehose activity.
- Interoperability with other apps and partner infrastructure is required.
- Delayed publication is possible; its scope and duration remain undecided.

**Security limitation:** Public text, self-disclosure and observable activity can still reveal associations. Independent DIDs and random delays do not establish absolute unlinkability. Do not launch under an absolute guarantee without a defensible security case.

## Identity and threat model

Use independent event accounts, keys, handles and public profiles; never publish a global login DID, user ID or reusable hash as the author. An internal domain-separated HMAC can derive an event identifier, but does not directly generate a did:plc DID or prove anonymity. Review provisioning, recovery keys and DID history as well as records.

The trusted mapping service, device holding the passphrase and PDS operator have different access to identity or activity metadata. Compromise can break isolation; do not claim protection from every operator or compromised service. Review public Freemind APIs and views before mirroring: a shared public ID or matching live text can bypass export-only timing protection.

## Publication proposal

- Hold content in a private outbox **before** any public PDS record is created.
- Persist a cryptographically random release delay, independent of identity and original event time; retries preserve the schedule. A 10–45 minute range is only an experiment, not a chosen or proven-safe policy.
- Mix eligible publications across independent authors and, where possible, events; randomize order subject to conversation dependencies. Sparse traffic requires holding or later publication, not an unsupported k-anonymity claim.
- Export no original send timestamps or global identifiers. Review required time fields, time-encoded record keys, commits, account creation, profile updates, ratings and links. Coarse createdAt alone does not hide firehose arrival.
- Process moderation removals promptly, rather than applying artificial delay; document residual signals.
- AT-only embargo does not hide already public Freemind messages or prevent exact-text matching. Random delay mitigates timing analysis, not all cross-event inference.

Release policy, minimum mixing population and maximum hold time need measurement and a product decision. Inactivity alone is not proof that a chat ended.

## Spaces and interoperability

Spaces public beta launched on December 1, 2026. Spaces provides access boundaries, not anonymous authorship; authorized people/apps can access all data in that space. Atmosphere Groups adds interoperable group context. [1](https://atproto.com/blog/the-spaces-public-beta-is-now-live)

Keep event-local identities in either path: public records using versioned Freemind lexicons, or an optional partner Space/Atmosphere Group. A personal Bluesky DID reused in several spaces remains linkable to authorized readers. Spaces does not automatically supply native Bluesky rendering, a feed or identity isolation.

A Bluesky post/feed projection is optional and separate from the native model. Reply gates do not prevent copying or outside discussion. Do not mirror past events without appropriate consent; deleting public records cannot recall external copies.

## Hosting

A PDS endpoint is normally discoverable through the public DID document. A shared host reveals provider affiliation; a person-specific host may itself correlate identities. Options include own/partner hosting and providers named by the Spaces announcement (Bluesky, Self Hosted Social, Eurosky, Blacksky, Northsky); verify event-account policies and operational capabilities before choosing. Self-hosting is supported, but price and compliance claims require separate evidence. [2](https://atproto.com/guides/self-hosting)

## Gate before implementation

Audit public IDs/hashes, text matching, timestamps and DID metadata across Freemind and AT; test pre-release confidentiality, retry idempotency and conversation references. Evaluate timing attacks under sparse and busy traffic, known user actions and operator/device compromise. Verify schema portability with a second app and explicitly document residual inference risk.

Existing configuration candidate: `features.atprotoMirror` in `src/config/events/types.ts`; it is not evidence of a working mirror. Login implementation and remaining limitations: [LOGIN_CONCEPT.md](LOGIN_CONCEPT.md). Decisions: see [OPEN_POINTS.md](OPEN_POINTS.md).

## Implementation status

Plan: add-on beside Freemind; per-event `features.atprotoMirror` plus global `app_settings.atproto_enabled` (default `false`) kill switch. Phase 0 audit: [ATPROTO_AUDIT.md](ATPROTO_AUDIT.md). Phase 1 foundation: service-role-only tables `atproto_identities`, `atproto_batches`, `atproto_outbox` (idempotency key, release window). No triggers, publisher or content export yet.

Phase 2 connection: `supabase/functions/atproto-pds/index.ts` is admin-only and reports PDS health, version, switch state and outbox counts in `src/components/admin/AtprotoStatusPanel.tsx`. An explicit button creates one single-use invite, a random test account under the reserved `atproto-test` scope, verifies password sign-in and `getSession`, then stores only its public DID/handle mapping. Passwords, access tokens and invites are not persisted or returned. The test is designed to create no post, record or outbox row and to work while the global switch remains off. `PDS_ADMIN_PASSWORD` is required; `PDS_HOST` is optional and defaults to the public Freemind PDS origin. Live status, 403 rejection and full account provisioning are verified: one `atproto-test` identity was created, password sign-in and `getSession` succeeded, the outbox remains empty and the global switch is `false`. Generated test handles keep the PDS local part within its 18-character limit. Rollback: switch off; full removal = drop the `atproto_*` tables and revert code.

Phase 3 lexicons and dry run: own lexicons `chat.freemind.opinion` and `chat.freemind.message` live in `supabase/functions/atproto-pds/lexicons/`; `records.ts` validates them, rounds `createdAt` to the hour and enforces the mixing rule (≥10 records from ≥5 identities). Admin action `run_test_batch` creates 5 fresh test identities, queues 10 synthetic `[Test]` records via `atproto_batches`/`atproto_outbox`, writes them in shuffled order with `com.atproto.repo.createRecord`, reads them back and deletes them again (outbox status `test_deleted`). It never reads real event data. Note: written test records briefly reach relays/the firehose before deletion. No exporter for real events exists yet; Berlin is not mirrored (no consent).

Test-run repair (2026-12-11): `records.ts` builds test outbox rows with random UUID `source_id` values, matching the existing database column. The readable `test:<batch>:<index>` key remains only in `idempotency_key`. A regression test covers the inserted rows; no schema, real-event export or release-policy change is required. This explicit infrastructure test bypasses waiting; it does not verify the planned live delay scheduler.

Repair verification: all eleven focused Deno tests and the documentation audit pass; `atproto-pds` is deployed. The direct live call returned admin-protected 403, so successful end-to-end batch execution remains unverified and awaits the administrator's dashboard test.

Automatic release (2026-12-12): the managed hourly HTTP schedule `atproto-release` calls `atproto-pds` with `{"action":"cron_release"}`, authenticated by the generated cron helper instead of an admin session; every other action stays admin-only. It applies the same rule as the admin button to each exportable event: global switch on, at most 60 due rows per run, mixing rule or deadline. Release is safe against overlap: due rows are claimed (`pending` → `publishing`) before any external write, a claim older than 15 minutes is handed back, and each record is written with `com.atproto.repo.putRecord` under a key derived by HMAC from the outbox row, so a retry overwrites the same record instead of adding a copy (lexicon record key is therefore `any`). A PDS account is stored for an identity only if none exists yet. Before writing, the current source is rechecked; rows whose opinion or message is hidden or gone become `cancelled` and are never published. A failed write returns the row to `pending` with `last_error`.
