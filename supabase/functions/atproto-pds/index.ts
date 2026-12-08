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

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const ActionSchema = z.object({ action: z.enum(["status", "create_test_identity"]) });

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

/** Explicit admin infrastructure test. It never creates a post or outbox row. */
async function createTestIdentity() {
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

  return { ok: true, did: account.did, handle: account.handle, sessionVerified: true, published: false };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  if (!(await callerIsAdmin(req))) return json({ ok: false, error: "forbidden" }, 403);

  const parsed = ActionSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ ok: false, error: "invalid_action" }, 400);

  try {
    if (parsed.data.action === "status") return json(await status());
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
