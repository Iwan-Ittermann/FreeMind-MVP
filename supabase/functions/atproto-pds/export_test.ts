import { assert, assertEquals } from "jsr:@std/assert@1";
import { MAX_DELAY_HOURS, MIN_DELAY_HOURS, planExport, releaseDecision, releaseWindow, splitPublishable } from "./export.ts";
import { batchReleasable, validateRecord } from "./records.ts";

const now = new Date("2026-12-11T12:00:00Z");
const H = 3600_000;

Deno.test("release time is always between 6 and 48 hours after enqueue", () => {
  for (const r of [0, 0.5, 0.999999]) {
    const w = releaseWindow(now, () => r);
    const after = Date.parse(w.releaseAfter) - now.getTime();
    assert(after >= MIN_DELAY_HOURS * H && after < MAX_DELAY_HOURS * H);
    assertEquals(Date.parse(w.releaseDeadline) - now.getTime(), MAX_DELAY_HOURS * H);
  }
});

Deno.test("export plan hides real IDs, rounds timestamps and passes the lexicon", () => {
  const items = planExport({
    eventSlug: "berlin", eventQuestion: "Welche Partei?", now, rand: () => 0.3,
    opinions: [{ id: "o1", user_id: "user-secret", text: "Meinung", created_at: "2025-02-01T10:37:12Z" }],
    messages: [{ id: "m1", sender_id: "user-secret", chat_id: "chat-secret", content: "Hallo", created_at: "2025-02-01T11:59:59Z" }],
    authorRef: (u) => `a:${u.length}`, conversationRef: (c) => `c${c.length}`,
  });
  assertEquals(items.length, 2);
  const text = JSON.stringify(items.map((i) => i.record));
  assert(!text.includes("user-secret") && !text.includes("chat-secret"));
  assertEquals(items[0].record.createdAt, "2025-02-01T10:00:00.000Z");
  for (const i of items) assertEquals(validateRecord(i.record), []);
});

Deno.test("too few authors wait until the deadline, then release", () => {
  const few = Array.from({ length: 10 }, () => ({ identityId: "same", releaseDeadline: new Date(now.getTime() + H).toISOString() }));
  assertEquals(releaseDecision(few, now, batchReleasable), "wait");
  assertEquals(releaseDecision(few, new Date(now.getTime() + 2 * H), batchReleasable), "release");
  const mixed = Array.from({ length: 10 }, (_, i) => ({ identityId: `id${i % 5}`, releaseDeadline: few[0].releaseDeadline }));
  assertEquals(releaseDecision(mixed, now, batchReleasable), "release");
  assertEquals(releaseDecision([], now, batchReleasable), "wait");
});

Deno.test("a post hidden after queuing is cancelled, not published", () => {
  const rows = [{ source_id: "visible" }, { source_id: "hidden" }];
  const { publish, cancel } = splitPublishable(rows, new Set(["visible"]));
  assertEquals(publish, [{ source_id: "visible" }]);
  assertEquals(cancel, [{ source_id: "hidden" }]);
});
