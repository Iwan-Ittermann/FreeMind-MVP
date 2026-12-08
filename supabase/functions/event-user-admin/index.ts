import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { callerIsAdmin } from "../_shared/admin-role.ts";
import { isValidSlug } from "../_shared/event-join.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: corsHeaders });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// User administration for dashboard-created events only. Historic events keep
// their established function APIs until their frontends are fully retired.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  if (!(await callerIsAdmin(req))) return json({ ok: false, error: "forbidden" }, 403);

  try {
    const body = await req.json().catch(() => ({}));
    const eventSlug = String(body.eventSlug ?? "");
    const signupId = String(body.signupId ?? "");
    if (body.action !== "delete_signup" || !isValidSlug(eventSlug) || !UUID.test(signupId)) {
      return json({ ok: false, error: "invalid_payload" }, 400);
    }

    const { data: signup, error: readError } = await supabase.from("event_signups")
      .select("id, auth_user_id, legacy_table")
      .eq("id", signupId).eq("event_slug", eventSlug).maybeSingle();
    if (readError) throw readError;
    if (!signup || signup.legacy_table !== "native") return json({ ok: false, error: "not_found" }, 404);

    if (signup.auth_user_id) {
      const { error } = await supabase.auth.admin.deleteUser(signup.auth_user_id);
      if (error) throw error;
    }

    // A contact channel may serve several events: remove only this event's link.
    const { error: channelError } = await supabase.from("contact_channel_events").delete().eq("event_signup_id", signupId);
    if (channelError) throw channelError;
    const { error: participantError } = await supabase.from("event_participants").delete()
      .eq("event_slug", eventSlug).eq("signup_id", signupId);
    if (participantError) throw participantError;
    const { error: sendError } = await supabase.from("event_campaign_sends").delete()
      .eq("event_slug", eventSlug).eq("signup_id", signupId);
    if (sendError) throw sendError;
    const { error: deleteError } = await supabase.from("event_signups").delete()
      .eq("id", signupId).eq("event_slug", eventSlug).eq("legacy_table", "native");
    if (deleteError) throw deleteError;

    return json({ ok: true, deleted: true });
  } catch (error) {
    console.error("event-user-admin error:", error);
    return json({ ok: false, error: "server_error" }, 500);
  }
});
