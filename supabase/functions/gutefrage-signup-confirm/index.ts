import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { eventSignups } from "../_shared/event-store.ts";
// Confirms a Gutefrage-event pre-registration. No account is created yet —
// passphrases and event mails follow once the date is fixed.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";



const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMIN_NOTIFY_EMAIL = Deno.env.get("ADMIN_NOTIFY_EMAIL") ?? "iwan@freemind.chat";

import { captureServer, eventProps } from "../_shared/gutefrage-attribution.ts";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

async function notifyAdmin(signupEmail: string, confirmedAt: string) {
  try {
    const { count } = await eventSignups(supabase, "gutefrage")
      .select("id:legacy_id", { count: "exact", head: true })
      .not("confirmed_at", "is", null)
      .eq("is_test", false);
    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-transactional-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SERVICE_ROLE}` },
      body: JSON.stringify({
        templateName: "gutefrage-admin-notify",
        recipientEmail: ADMIN_NOTIFY_EMAIL,
        idempotencyKey: `gutefrage-admin-${signupEmail}-${confirmedAt}`,
        templateData: { email: signupEmail, confirmedAt, confirmedTotal: count ?? undefined },
      }),
    });
    if (!res.ok) console.error("gutefrage admin notify failed:", res.status, await res.text());
  } catch (err) {
    console.error("gutefrage admin notify error:", err);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const { token } = await req.json();
    if (typeof token !== "string" || token.length < 10 || token.length > 128) {
      return Response.json({ status: "invalid" }, { status: 400, headers: corsHeaders });
    }

    const { data: row } = await eventSignups(supabase, "gutefrage")
      .select("id:legacy_id, email, confirmed_at, confirm_token_expires_at")
      .eq("confirm_token", token)
      .maybeSingle();
    if (!row) return Response.json({ status: "invalid" }, { headers: corsHeaders });

    if (row.confirmed_at) {
      return Response.json({ status: "already_confirmed", email: row.email }, { headers: corsHeaders });
    }
    if (!row.confirm_token_expires_at || new Date(row.confirm_token_expires_at) < new Date()) {
      return Response.json({ status: "expired", email: row.email }, { headers: corsHeaders });
    }

    const confirmedAt = new Date().toISOString();
    // Atomic first-time transition: only one request can flip confirmed_at.
    const { data: flipped, error } = await eventSignups(supabase, "gutefrage").update({
      confirmed_at: confirmedAt,
      confirm_token: null,
      confirm_token_expires_at: null,
    }).eq("legacy_id", row.id).is("confirmed_at", null)
      .select("id:legacy_id, post_id:attribution->>post_id, utm_source:attribution->>utm_source, utm_medium:attribution->>utm_medium, utm_campaign:attribution->>utm_campaign, utm_content:attribution->>utm_content, is_test, analytics_id:attribution->>analytics_id");
    if (error) throw error;
    if (!flipped?.length) return Response.json({ status: "already_confirmed", email: row.email }, { headers: corsHeaders });
    const f = flipped[0];
    await captureServer("gf_signup_confirmed", f.analytics_id ?? `gf_signup_${f.id}`, eventProps(f), crypto.randomUUID());

    await notifyAdmin(row.email, confirmedAt);

    return Response.json({ status: "ok", email: row.email }, { headers: corsHeaders });
  } catch (err) {
    console.error("gutefrage-signup-confirm error:", err);
    return Response.json({ status: "error" }, { status: 500, headers: corsHeaders });
  }
});
