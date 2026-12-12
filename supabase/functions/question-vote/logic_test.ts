import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { clusterWarning, netPrefix, resultsVisible, roundClosed, tally, votesPerHour } from "./logic.ts";

Deno.test("a round closes exactly at its end and takes no later votes", () => {
  const end = "2026-12-19T12:00:00Z";
  assertEquals(roundClosed(end, Date.parse("2026-12-19T11:59:59Z")), false);
  assertEquals(roundClosed(end, Date.parse("2026-12-19T12:00:00Z")), true);
});

Deno.test("bars are hidden until the visitor voted or the week is over", () => {
  assertEquals(resultsVisible(false, false), false);
  assertEquals(resultsVisible(true, false), true);
  assertEquals(resultsVisible(false, true), true);
});

Deno.test("network prefix groups neighbours and keeps other networks apart", () => {
  assertEquals(netPrefix("203.0.113.7"), netPrefix("203.0.113.200"));
  assertEquals(netPrefix("203.0.113.7") === netPrefix("203.0.114.7"), false);
  assertEquals(netPrefix("2001:db8:1:2::5"), "2001:db8:1");
});

Deno.test("tally counts every option, including those without votes", () => {
  assertEquals(tally(["a", "b"], [{ option_id: "a" }, { option_id: "a" }, { option_id: "x" }]), { a: 2, b: 0 });
});

Deno.test("monitor warns only with enough votes concentrated in one network", () => {
  assertEquals(clusterWarning(["n", "n", "n"]), false);
  assertEquals(clusterWarning([...Array(4).fill("n"), ...["a", "b", "c", "d", "e", "f"]]), true);
  assertEquals(clusterWarning(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]), false);
});

Deno.test("votes are grouped per hour in order", () => {
  assertEquals(votesPerHour(["2026-12-12T10:05:00Z", "2026-12-12T09:59:00Z", "2026-12-12T10:40:00Z"]), [
    { hour: "2026-12-12T09:00:00Z", count: 1 }, { hour: "2026-12-12T10:00:00Z", count: 2 },
  ]);
});
