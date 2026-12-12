import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { callerIsAdmin } from "../_shared/admin-role.ts";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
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
import { hmac, encryptAddress, decryptAddress } from "../_shared/contact-crypto.ts";
import { idempotencyKey, MAX_RELEASE_PER_CALL, planExport, releaseDecision, splitPublishable, STALE_CLAIM_MS } from "./export.ts";
import { batchReleasable, roundToHour, shuffle, syntheticRecords, testOutboxRows, validateRecord } from "./records.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const ActionSchema = z.object({
  action: z.enum(["status", "create_test_identity", "run_test_batch", "export_preview", "export_enqueue", "export_release", "set_enabled", "cron_release"]),
  eventSlug: z.enum(["berlin"]).optional(),
  enabled: z.boolean().optional(),
  confirm: z.literal("VERÖFFENTLICHEN").optional(),
});
// Event slug -> app_settings key holding its topic short code.
const EXPORT_TOPICS: Record<string, string> = { berlin: "archive_topic_short_code" };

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
  const { data: rows, error: outError } = await supabase.from("atproto_outbox")
    .insert(testOutboxRows(items, TEST_EVENT_SLUG, batch.id, now)).select("id, identity_id, payload");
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

async function setting(key: string): Promise<string | null> {
  const { data, error } = await supabase.from("app_settings").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return data?.value ?? null;
}

async function loadEventSource(eventSlug: string) {
  const shortCode = await setting(EXPORT_TOPICS[eventSlug]);
  const { data: topic, error } = await supabase.from("topics").select("id, title").eq("short_code", shortCode ?? "").single();
  if (error) throw error;
  const { data: opinions, error: oErr } = await supabase.from("opinions")
    .select("id, user_id, text, created_at").eq("topic_id", topic.id).eq("visible", true);
  if (oErr) throw oErr;
  const { data: chats, error: cErr } = await supabase.from("chats").select("id").eq("topic_id", topic.id);
  if (cErr) throw cErr;
  const chatIds = chats.map((c) => c.id);
  const { data: messages, error: mErr } = chatIds.length
    ? await supabase.from("chat_messages").select("id, sender_id, chat_id, content, created_at").in("chat_id", chatIds).eq("visible", true)
    : { data: [], error: null };
  if (mErr) throw mErr;
  return { topic, opinions: opinions ?? [], messages: messages ?? [] };
}

async function buildPlan(eventSlug: string) {
  const src = await loadEventSource(eventSlug);
  const authorIds = [...new Set([...src.opinions.map((o) => o.user_id), ...src.messages.map((m) => m.sender_id)])];
  const chatIds = [...new Set(src.messages.map((m) => m.chat_id))];
  const authorRefs = new Map(await Promise.all(authorIds.map(async (u) => [u, (await hmac(`atproto-author:${eventSlug}`, u)).slice(0, 32)] as const)));
  const convRefs = new Map(await Promise.all(chatIds.map(async (c) => [c, (await hmac(`atproto-conv:${eventSlug}`, c)).slice(0, 24)] as const)));
  const items = planExport({
    eventSlug, eventQuestion: src.topic.title, opinions: src.opinions, messages: src.messages,
    authorRef: (u) => authorRefs.get(u)!, conversationRef: (c) => convRefs.get(c)!, now: new Date(), rand: Math.random,
  });
  for (const item of items) {
    const errors = validateRecord(item.record);
    if (errors.length) throw new Error(`lexicon_invalid:${errors.join(",")}`);
  }
  return { items, question: src.topic.title, authors: authorIds.length };
}

async function exportPreview(eventSlug: string) {
  const { items, question, authors } = await buildPlan(eventSlug);
  const { count: queued } = await supabase.from("atproto_outbox").select("id", { count: "exact", head: true }).eq("event_slug", eventSlug);
  return {
    ok: true, eventSlug, question, authors,
    opinions: items.filter((i) => i.kind === "opinion").length,
    messages: items.filter((i) => i.kind === "message").length,
    alreadyQueued: queued ?? 0,
    samples: items.slice(0, 3).map((i) => i.record),
  };
}

/** Writes the private outbox only; nothing leaves Freemind here. Idempotent via idempotency_key. */
async function exportEnqueue(eventSlug: string) {
  const { items } = await buildPlan(eventSlug);
  const refs = [...new Set(items.map((i) => i.authorRef))];
  const { error: idErr } = await supabase.from("atproto_identities")
    .upsert(refs.map((r) => ({ event_slug: eventSlug, internal_ref: r })), { onConflict: "event_slug,internal_ref", ignoreDuplicates: true });
  if (idErr) throw idErr;
  const { data: ids, error } = await supabase.from("atproto_identities").select("id, internal_ref").eq("event_slug", eventSlug).in("internal_ref", refs);
  if (error) throw error;
  const idByRef = new Map(ids.map((r) => [r.internal_ref, r.id]));
  const rows = items.map((i) => ({
    event_slug: eventSlug, identity_id: idByRef.get(i.authorRef), record_kind: i.kind, source_id: i.sourceId,
    idempotency_key: idempotencyKey(eventSlug, i.kind, i.sourceId), payload: i.record,
    release_after: i.releaseAfter, release_deadline: i.releaseDeadline,
  }));
  const { data: inserted, error: insErr } = await supabase.from("atproto_outbox")
    .upsert(rows, { onConflict: "idempotency_key", ignoreDuplicates: true }).select("id");
  if (insErr) throw insErr;
  return { ok: true, eventSlug, planned: rows.length, newlyQueued: inserted?.length ?? 0, identities: refs.length };
}

type IdentityRow = { id: string; did: string | null; handle: string | null; key_ref: string | null };

/** Creates the PDS account on first release; its password is stored only AES-GCM encrypted. */
async function sessionFor(identity: IdentityRow, host: string) {
  if (!identity.did || !identity.key_ref) {
    const description = await describeServer(host);
    const token = randomToken(12);
    const password = randomToken(36);
    const domain = description.availableUserDomains?.find((d) => /^\.[a-z0-9.-]+$/i.test(d));
    if (!domain) throw new Error("pds_handle_domain_missing");
    const invite = await pdsRequest<Invite>(host, "com.atproto.server.createInviteCode", {
      method: "POST", headers: { Authorization: adminAuthorization(adminPassword()), "Content-Type": "application/json" }, body: JSON.stringify({ useCount: 1 }),
    });
    const account = await pdsRequest<Account>(host, "com.atproto.server.createAccount", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle: `u-${token.slice(0, 12)}${domain}`, email: `atproto-${token}@accounts.freemind.chat`, password, inviteCode: invite.code }),
    });
    const { data: stored, error } = await supabase.from("atproto_identities")
      .update({ did: account.did, handle: account.handle, key_ref: await encryptAddress(password) })
      .eq("id", identity.id).is("did", null).select("id");
    if (error) throw error;
    if (stored?.length) return { did: account.did, accessJwt: account.accessJwt };
    // A parallel run stored an account first: use that one, so an identity never splits over two repos.
    const { data: current, error: curErr } = await supabase.from("atproto_identities").select("id, did, handle, key_ref").eq("id", identity.id).single();
    if (curErr) throw curErr;
    identity = current;
  }
  if (!identity.did || !identity.key_ref) throw new Error("pds_identity_incomplete");
  const session = await pdsRequest<Account>(host, "com.atproto.server.createSession", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: identity.did, password: await decryptAddress(identity.key_ref) }),
  });
  return { did: session.did, accessJwt: session.accessJwt };
}

/** Source IDs of a kind that are still visible in Freemind right now. */
async function visibleSources(table: "opinions" | "chat_messages", ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase.from(table).select("id").in("id", ids).eq("visible", true);
  if (error) throw error;
  return data.map((r) => r.id as string);
}

/**
 * Releases due outbox rows as one mixed batch. Requires the global switch.
 * Rows are claimed (pending -> publishing) before any external write, so an admin click and the
 * hourly schedule can never publish the same row twice; the record key is derived from the row,
 * so a retry after a lost status update overwrites the same record instead of adding a copy.
 */
async function exportRelease(eventSlug: string) {
  if (!(await globalEnabled())) return { ok: false, error: "switch_off" };
  const now = new Date();
  const outbox = () => supabase.from("atproto_outbox");
  // Hand back claims of a run that died mid-way.
  await outbox().update({ status: "pending" }).eq("event_slug", eventSlug).eq("status", "publishing")
    .lt("updated_at", new Date(now.getTime() - STALE_CLAIM_MS).toISOString());
  const { data: due, error } = await outbox()
    .select("id, identity_id, release_deadline").eq("event_slug", eventSlug).eq("status", "pending")
    .lte("release_after", now.toISOString()).order("release_after").limit(MAX_RELEASE_PER_CALL);
  if (error) throw error;
  const { data: next } = await outbox().select("release_after")
    .eq("event_slug", eventSlug).eq("status", "pending").gt("release_after", now.toISOString()).order("release_after").limit(1);
  const nextAt = next?.[0]?.release_after ?? null;
  const decide = (rows: { identity_id: string; release_deadline: string }[]) =>
    releaseDecision(rows.map((d) => ({ identityId: d.identity_id, releaseDeadline: d.release_deadline })), now, batchReleasable);
  const waiting = { ok: true, released: 0, failed: 0, cancelled: 0, due: due.length, nextAt };
  if (decide(due) === "wait") return waiting;

  const { data: claimed, error: claimErr } = await outbox().update({ status: "publishing", updated_at: now.toISOString() })
    .in("id", due.map((d) => d.id)).eq("status", "pending")
    .select("id, identity_id, payload, release_deadline, record_kind, source_id");
  if (claimErr) throw claimErr;
  const release = (ids: string[], patch: Record<string, unknown>) =>
    ids.length ? outbox().update({ ...patch, updated_at: new Date().toISOString() }).in("id", ids) : Promise.resolve();

  // Posts hidden or deleted since they were queued must not go out.
  const sourceIds = (kind: string) => claimed.filter((r) => r.record_kind === kind).map((r) => r.source_id as string);
  const visible = new Set([
    ...(await visibleSources("opinions", sourceIds("opinion"))),
    ...(await visibleSources("chat_messages", sourceIds("message"))),
  ]);
  const { publish, cancel } = splitPublishable(claimed, visible);
  await release(cancel.map((r) => r.id), { status: "cancelled", last_error: "source_hidden" });
  if (decide(publish) === "wait") {
    await release(publish.map((r) => r.id), { status: "pending" });
    return { ...waiting, cancelled: cancel.length };
  }

  const identityIds = [...new Set(publish.map((d) => d.identity_id))];
  const { data: batch, error: bErr } = await supabase.from("atproto_batches").insert({
    event_slug: eventSlug, item_count: publish.length, identity_count: identityIds.length, rounded_at: roundToHour(now), status: "publishing",
  }).select("id").single();
  if (bErr) throw bErr;
  const { data: identities, error: iErr } = await supabase.from("atproto_identities").select("id, did, handle, key_ref").in("id", identityIds);
  if (iErr) throw iErr;
  const host = pdsHost();
  const sessions = new Map<string, { did: string; accessJwt: string }>();
  let published = 0;
  let failed = 0;
  for (const row of shuffle(publish)) {
    try {
      if (!sessions.has(row.identity_id)) sessions.set(row.identity_id, await sessionFor(identities.find((i) => i.id === row.identity_id)!, host));
      const s = sessions.get(row.identity_id)!;
      const record = row.payload as { $type: string };
      const rkey = (await hmac("atproto-rkey", row.id)).replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
      const created = await pdsRequest<{ uri: string }>(host, "com.atproto.repo.putRecord", {
        method: "POST", headers: { Authorization: `Bearer ${s.accessJwt}`, "Content-Type": "application/json" },
        body: JSON.stringify({ repo: s.did, collection: record.$type, rkey, record, validate: false }),
      });
      await release([row.id], { status: "published", published_uri: created.uri, batch_id: batch.id });
      published++;
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message.slice(0, 200) : "unknown";
      await release([row.id], { status: "pending", last_error: message });
    }
  }
  await supabase.from("atproto_batches").update({ status: failed ? "partial" : "published", published_at: new Date().toISOString() }).eq("id", batch.id);
  return { ok: true, released: published, failed, cancelled: cancel.length, due: due.length, nextAt };
}

/** Hourly schedule: same rule as the admin button, for every exportable event. */
async function cronRelease() {
  const results: Record<string, unknown> = {};
  for (const eventSlug of Object.keys(EXPORT_TOPICS)) results[eventSlug] = await exportRelease(eventSlug);
  console.log("atproto cron release:", JSON.stringify(results));
  return { ok: true, results };
}

async function setEnabled(enabled: boolean) {
  const { error } = await supabase.from("app_settings").update({ value: String(enabled), updated_at: new Date().toISOString() }).eq("key", "atproto_enabled");
  if (error) throw error;
  return { ok: true, enabled };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  const parsed = ActionSchema.safeParse(await req.json().catch(() => ({})));
  // The schedule authenticates with the managed cron credential; everything else needs an admin.
  if (parsed.success && parsed.data.action === "cron_release") {
    const denied = authenticateCronRequest(req);
    if (denied) return denied;
  } else if (!(await callerIsAdmin(req))) return json({ ok: false, error: "forbidden" }, 403);
  if (!parsed.success) return json({ ok: false, error: "invalid_action" }, 400);

  try {
    if (parsed.data.action === "cron_release") return json(await cronRelease());
    if (parsed.data.action === "status") return json(await status());
    if (parsed.data.action === "run_test_batch") return json(await runTestBatch());
    const { action, eventSlug, enabled, confirm } = parsed.data;
    if (action === "set_enabled") {
      if (enabled === undefined || (enabled && !confirm)) return json({ ok: false, error: "confirmation_required" }, 400);
      return json(await setEnabled(enabled));
    }
    if (action.startsWith("export_")) {
      if (!eventSlug) return json({ ok: false, error: "event_required" }, 400);
      if (action === "export_preview") return json(await exportPreview(eventSlug));
      if (!confirm) return json({ ok: false, error: "confirmation_required" }, 400);
      if (action === "export_enqueue") return json(await exportEnqueue(eventSlug));
      return json(await exportRelease(eventSlug));
    }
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
