import { assert, assertEquals } from "jsr:@std/assert@1";
import { batchReleasable, MESSAGE, OPINION, roundToHour, syntheticRecords, testOutboxRows, validateRecord } from "./records.ts";

Deno.test("valid opinion passes the lexicon check", () => {
  assertEquals(validateRecord({ $type: OPINION, text: "x", eventSlug: "klima", createdAt: "2026-12-11T12:00:00.000Z" }), []);
});
Deno.test("message with bad replyTo and long text fails", () => {
  const errors = validateRecord({ $type: MESSAGE, text: "a".repeat(1001), eventSlug: "klima", conversationRef: "p", replyTo: "http://x", createdAt: "2026-12-11T12:00:00.000Z" });
  assertEquals(errors, ["text", "replyTo"]);
});
Deno.test("timestamps are rounded to the hour", () => {
  assertEquals(roundToHour(new Date("2026-12-11T12:34:56.789Z")), "2026-12-11T12:00:00.000Z");
});
Deno.test("batch needs at least 10 items from 5 identities", () => {
  const four = Array.from({ length: 12 }, (_, i) => ({ identityId: `id${i % 4}` }));
  const five = Array.from({ length: 10 }, (_, i) => ({ identityId: `id${i % 5}` }));
  assert(!batchReleasable(four));
  assert(!batchReleasable(five.slice(0, 9)));
  assert(batchReleasable(five));
});
Deno.test("synthetic dry run is releasable and lexicon-valid", () => {
  const items = syntheticRecords(["a", "b", "c", "d", "e"], "atproto-test", "2026-12-11T12:00:00.000Z");
  assert(batchReleasable(items));
  for (const i of items) assertEquals(validateRecord(i.record), []);
});

Deno.test("test outbox uses unique UUID source IDs without changing retry keys or records", () => {
  const now = "2026-12-11T12:00:00.000Z";
  const batchId = "b63bfe8a-bfa3-44f9-8565-96f3ea16b8d5";
  const items = syntheticRecords(["a", "b", "c", "d", "e"], "atproto-test", now);
  const rows = testOutboxRows(items, "atproto-test", batchId, now);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  assertEquals(rows.length, 10);
  assertEquals(new Set(rows.map((row) => row.source_id)).size, 10);
  for (const [i, row] of rows.entries()) {
    assert(uuid.test(row.source_id));
    assertEquals(row.idempotency_key, `test:${batchId}:${i}`);
    assertEquals(row.identity_id, items[i].identityId);
    assertEquals(row.payload, items[i].record);
    assertEquals(row.event_slug, "atproto-test");
    assertEquals(row.batch_id, batchId);
    assertEquals(row.release_after, now);
    assertEquals(row.release_deadline, now);
  }
});
