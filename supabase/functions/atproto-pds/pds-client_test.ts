import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizeAdminPassword, normalizePdsHost, testAccountInput } from "./pds-client.ts";

Deno.test("test identity uses only a PDS-provided handle domain", () => {
  const input = testAccountInput({ availableUserDomains: [".pds.freemind.chat"] }, "abc123", "not-a-real-password");
  assertEquals(input.handle, "test-abc123.pds.freemind.chat");
  assertEquals(input.email, "atproto-test-abc123@accounts.freemind.chat");
});

Deno.test("test identity keeps the PDS local handle part within 18 characters", () => {
  const token = "abcdefghijklmnopqrstuvwx";
  const input = testAccountInput({ availableUserDomains: [".pds.freemind.chat"] }, token, "not-a-real-password");
  assertEquals(input.handle, "test-abcdefghijkl.pds.freemind.chat");
  assertEquals(input.handle.split(".")[0].length <= 18, true);
  assertEquals(input.email, `atproto-test-${token}@accounts.freemind.chat`);
});

Deno.test("test identity rejects a missing handle domain", () => {
  assertThrows(() => testAccountInput({}, "abc123", "secret"));
});

Deno.test("admin password accepts a value or a pasted env assignment", () => {
  assertEquals(normalizeAdminPassword("value"), "value");
  assertEquals(normalizeAdminPassword("PDS_ADMIN_PASSWORD=value\n"), "value");
  assertEquals(normalizeAdminPassword('PDS_ADMIN_PASSWORD="value"'), "value");
  assertEquals(normalizeAdminPassword("'value'"), "value");
});

Deno.test("PDS host is HTTPS origin only", () => {
  assertEquals(normalizePdsHost("https://pds.freemind.chat"), "https://pds.freemind.chat");
  assertThrows(() => normalizePdsHost("http://pds.freemind.chat"));
  assertThrows(() => normalizePdsHost("https://admin:secret@pds.freemind.chat"));
  assertThrows(() => normalizePdsHost("https://pds.freemind.chat/private"));
});
