import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { callerIsAdmin } from "../_shared/admin-role.ts";
import {
  adminAuthorization,
  DEFAULT_PDS_HOST,
  normalizePdsHost,
  PdsRequestError,
  pdsRequest,
  randomToken,
  TEST_EVENT_SLUG,
  testAccountInput,
  type PdsDescription,
} from "./pds-client.ts";
import { batchReleasable, roundToHour, shuffle, syntheticRecords, validateRecord } from "./records.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const ActionSchema = z.object({ action: z.enum(["status", "create_test_identity", "run_test_batch"]) });

type Health = { version?: string };
type Account = { did: string; handle: string; accessJwt: string };
type Invite = { code: string };

function pdsHost(): string {
  return normalizePdsHost(Deno.env.get("PDS_HOST") ?? DEFAULT_PDS_HOST);
}

function adminPassword(): string {
  const password = Deno.env.get("PDS_ADMIN_PASSWORD");
  if (!password) throw new Error("pds_admin_not_configured");
  return password;
}

async function describeServer(host: string): Promise<PdsDescription> {
  return await pdsRequest<PdsDescription>(host, "com.atproto.server.describeServer");
}

async function countOutbox(status?: string): Promise<number> {
  let query = supabase.from("atproto_outbox").select("id", { count: "exact", head: true });
  if (status) query = query.eq("status", status);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function globalEnabled(): Promise<boolean> {
  const { data, error } = await supabase.from("app_settings").select("value").eq("key", "atproto_enabled").maybeSingle();
  if (error) throw error;
  return data?.value === "true";
}

async function status() {
  const host = pdsHost();
  const [enabled, total, pending, published, failed] = await Promise.all([
    globalEnabled(),
    countOutbox(),
    countOutbox("pending"),
    countOutbox("published"),
    countOutbox("failed"),
  ]);
  const base = {
    ok: true,
    host: new URL(host).host,
    configured: Boolean(Deno.env.get("PDS_ADMIN_PASSWORD")),
    enabled,
    outbox: { total, pending, published, failed },
  };
  try {
    const [health, description] = await Promise.all([
      pdsRequest<Health>(host, "_health"),
      describeServer(host),
    ]);
    return { ...base, reachable: true, version: health.version ?? null, handleDomains: description.availableUserDomains ?? [] };
  } catch (error) {
    console.error("PDS status unavailable:", error instanceof Error ? error.message : "unknown");
    return { ...base, reachable: false, version: null, handleDomains: [] };
  }
}

/** Creates one test account; the password and session exist only in memory. */
async function provisionTestAccount() {
  const host = pdsHost();
  const passwordForAdmin = adminPassword();
  const authorization = adminAuthorization(passwordForAdmin);
  const description = await describeServer(host);
  const token = randomToken(12);
  const accountPassword = randomToken(36);
  const input = testAccountInput(description, token, accountPassword);

  const invite = await pdsRequest<Invite>(host, "com.atproto.server.createInviteCode", {
    method: "POST",
    headers: { Authorization: authorization, "Content-Type": "application/json" },
    body: JSON.stringify({ useCount: 1 }),
  });
  const account = await pdsRequest<Account>(host, "com.atproto.server.createAccount", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, inviteCode: invite.code }),
  });
  const session = await pdsRequest<Account>(host, "com.atproto.server.createSession", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: account.handle, password: accountPassword }),
  });
  const verified = await pdsRequest<{ did: string; handle: string }>(host, "com.atproto.server.getSession", {
    headers: { Authorization: `Bearer ${session.accessJwt}` },
  });
  if (verified.did !== account.did || verified.handle !== account.handle) throw new Error("pds_session_mismatch");

  const { error } = await supabase.from("atproto_identities").insert({
    event_slug: TEST_EVENT_SLUG,
    internal_ref: `test:${token}`,
    did: account.did,
    handle: account.handle,
  });
  if (error) throw error;

  const { data: row, error: idError } = await supabase.from("atproto_identities")
    .select("id").eq("event_slug", TEST_EVENT_SLUG).eq("internal_ref", `test:${token}`).single();
  if (idError) throw idError;
  return { id: row.id as string, did: account.did, handle: account.handle, accessJwt: session.accessJwt };
}

/** Explicit admin infrastructure test. It never creates a post or outbox row. */
async function createTestIdentity() {
  const account = await provisionTestAccount();
  return { ok: true, did: account.did, handle: account.handle, sessionVerified: true, published: false };
}

/**
 * Dry run of the full pipeline with synthetic test content only: 5 fresh test identities,
 * 10 lexicon records via the outbox, mixing rule, shuffled writes, read-back, then deletion.
 * Never touches real event data and does not depend on the global switch.
 */
async function runTestBatch() {
  const host = pdsHost();
  const accounts = [];
  for (let i = 0; i < 5; i++) accounts.push(await provisionTestAccount());
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const createdAt = roundToHour(new Date());
  const items = syntheticRecords(accounts.map((a) => a.id), TEST_EVENT_SLUG, createdAt);
  for (const item of items) {
    const errors = validateRecord(item.record);
    if (errors.length) throw new Error(`lexicon_invalid:${errors.join(",")}`);
  }
  if (!batchReleasable(items)) throw new Error("batch_not_releasable");

  const { data: batch, error: batchError } = await supabase.from("atproto_batches").insert({
    event_slug: TEST_EVENT_SLUG, item_count: items.length, identity_count: accounts.length, rounded_at: createdAt, status: "pending",
  }).select("id").single();
  if (batchError) throw batchError;
  const now = new Date().toISOString();
  const { data: rows, error: outError } = await supabase.from("atproto_outbox").insert(items.map((item, i) => ({
    event_slug: TEST_EVENT_SLUG, identity_id: item.identityId, batch_id: batch.id, record_kind: item.kind,
    source_id: `test:${batch.id}:${i}`, idempotency_key: `test:${batch.id}:${i}`, payload: item.record,
    release_after: now, release_deadline: now,
  }))).select("id, identity_id, payload");
  if (outError) throw outError;

  let verified = 0;
  let deleted = 0;
  for (const row of shuffle(rows)) {
    const account = byId.get(row.identity_id)!;
    const record = row.payload as { $type: string };
    const auth = { Authorization: `Bearer ${account.accessJwt}`, "Content-Type": "application/json" };
    try {
      const created = await pdsRequest<{ uri: string }>(host, "com.atproto.repo.createRecord", {
        method: "POST", headers: auth, body: JSON.stringify({ repo: account.did, collection: record.$type, record, validate: false }),
      });
      const rkey = created.uri.split("/").pop()!;
      const read = await pdsRequest<{ value: { text?: string } }>(host,
        `com.atproto.repo.getRecord?repo=${encodeURIComponent(account.did)}&collection=${record.$type}&rkey=${rkey}`);
      if (read.value?.text === (record as { text: string }).text) verified++;
      await pdsRequest(host, "com.atproto.repo.deleteRecord", {
        method: "POST", headers: auth, body: JSON.stringify({ repo: account.did, collection: record.$type, rkey }),
      });
      deleted++;
      await supabase.from("atproto_outbox").update({ status: "test_deleted", published_uri: created.uri, updated_at: new Date().toISOString() }).eq("id", row.id);
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 200) : "unknown";
      await supabase.from("atproto_outbox").update({ status: "failed", last_error: message, updated_at: new Date().toISOString() }).eq("id", row.id);
    }
  }
  await supabase.from("atproto_batches").update({ status: verified === rows.length ? "test_done" : "test_failed", published_at: new Date().toISOString() }).eq("id", batch.id);
  return { ok: verified === rows.length, batchId: batch.id, identities: accounts.length, records: rows.length, verified, deleted, realDataUsed: false };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  if (!(await callerIsAdmin(req))) return json({ ok: false, error: "forbidden" }, 403);

  const parsed = ActionSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ ok: false, error: "invalid_action" }, 400);

  try {
    if (parsed.data.action === "status") return json(await status());
    if (parsed.data.action === "run_test_batch") return json(await runTestBatch());
    return json(await createTestIdentity());
  } catch (error) {
    // PdsRequestError contains only operation, HTTP status and a public error code.
    console.error("atproto-pds action failed:", error instanceof Error ? error.message : "unknown");
    const details = error instanceof PdsRequestError
      ? { operation: error.operation, status: error.status, code: error.code }
      : undefined;
    return json({ ok: false, error: parsed.data.action === "status" ? "status_failed" : "pds_test_failed", details }, 502);
  }
});
