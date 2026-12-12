# atproto-pds

- AT release claims outbox rows before any PDS write and uses row-derived record keys with `putRecord`, so the schedule and admin clicks never double-publish.
