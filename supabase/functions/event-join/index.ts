// Shared join for dashboard-created events: no e-mail needed.
// Creates the event-scoped account for the person's passphrase, records the
// signup + participant and logs the IP (moderation). The client then signs in.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { passphraseToEmail, passphraseToPassword } from "../_shared/passphrase.ts";
import { isJoinablePhase, isValidSlug, MAX_JOINS_PER_IP_PER_HOUR } from "../_shared/event-join.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const PASS_RE = /^[a-z]+-[a-z]+-[a-z]+-\d{1,2}$/;
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ status: "error" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const slug = body.eventSlug;
    const phrase = typeof body.passphrase === "string" ? body.passphrase.trim().toLowerCase() : "";
    const language = body.language === "en" ? "en" : "de";
    if (!isValidSlug(slug) || !PASS_RE.test(phrase)) return json({ status: "invalid" }, 400);

    const { data: ev } = await supabase.from("events").select("slug, phase").eq("slug", slug).maybeSingle();
    if (!ev || !isJoinablePhase(ev.phase)) return json({ status: "closed" }, 403);

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
    if (ip) {
      const since = new Date(Date.now() - 3600_000).toISOString();
      const { count } = await supabase.from("event_signups").select("id", { count: "exact", head: true })
        .eq("event_slug", slug).eq("signup_ip", ip).gte("created_at", since);
      if ((count ?? 0) >= MAX_JOINS_PER_IP_PER_HOUR) return json({ status: "rate_limited" }, 429);
    }

    const { data: created, error } = await supabase.auth.admin.createUser({
      email: passphraseToEmail(phrase, slug),
      password: passphraseToPassword(phrase),
      email_confirm: true,
      user_metadata: { scope: slug },
    });
    if (error) {
      if (/already/i.test(error.message)) return json({ status: "exists" });
      console.error("createUser:", error.message);
      return json({ status: "error" }, 500);
    }
    const userId = created.user!.id;
    const now = new Date().toISOString();
    const { data: signup, error: sErr } = await supabase.from("event_signups").insert({
      event_slug: slug, email: null, auth_user_id: userId, signup_ip: ip, confirmed_at: now, language,
    }).select("id").single();
    if (sErr) throw sErr;
    const { error: pErr } = await supabase.from("event_participants")
      .upsert({ event_slug: slug, user_id: userId, signup_id: signup.id }, { onConflict: "event_slug,user_id" });
    if (pErr) throw pErr;
    return json({ status: "ok" });
  } catch (err) {
    console.error("event-join error:", err);
    return json({ status: "error" }, 500);
  }
});
