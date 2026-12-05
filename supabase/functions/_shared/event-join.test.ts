import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isExpired, isJoinablePhase, isValidEmail, isValidSlug, LIVE_CHANNEL_KINDS, notificationText } from "./event-join.ts";

Deno.test("draft and ended events cannot be joined", () => {
  assertEquals(isJoinablePhase("draft"), false);
  assertEquals(isJoinablePhase("ended"), false);
  assert(isJoinablePhase("preregistration"));
  assert(isJoinablePhase("live"));
});
Deno.test("foreign or malformed slugs are rejected", () => {
  assertEquals(isValidSlug("../wedium"), false);
  assertEquals(isValidSlug("A"), false);
  assert(isValidSlug("mein-event"));
});
Deno.test("expired confirmation codes are refused", () => {
  assert(isExpired("2020-01-01T00:00:00Z"));
  assert(isExpired(null));
  assertEquals(isExpired(new Date(Date.now() + 60_000).toISOString()), false);
});
Deno.test("only e-mail is live until messenger connections exist", () => {
  assertEquals([...LIVE_CHANNEL_KINDS], ["email"]);
});
Deno.test("notifications never contain opinion text", () => {
  assertEquals(notificationText("Testevent", "reply"), "Neue Antwort in Testevent");
});
Deno.test("email validation", () => {
  assert(isValidEmail("a@b.de"));
  assertEquals(isValidEmail("nope"), false);
});
