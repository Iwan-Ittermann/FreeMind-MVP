import { assert, assertEquals } from "jsr:@std/assert@1";
import { batchReleasable, MESSAGE, OPINION, roundToHour, syntheticRecords, validateRecord } from "./records.ts";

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
