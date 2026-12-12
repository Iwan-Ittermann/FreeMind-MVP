import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { callerIsAdmin } from "../_shared/admin-role.ts";
import { hmac } from "../_shared/contact-crypto.ts";
import { clusterWarning, netPrefix, resultsVisible, roundClosed, tally, topNetShare, votesPerHour } from "./logic.ts";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("state") }),
  z.object({ action: z.literal("vote"), optionId: z.string().uuid() }),
  z.object({ action: z.literal("admin") }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const svc = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;

async function latestRound(db: ReturnType<typeof svc>) {
  const { data: round } = await db.from("question_vote_rounds").select("id, starts_at, ends_at")
    .lte("starts_at", new Date().toISOString()).order("starts_at", { ascending: false }).limit(1).maybeSingle();
  if (!round) return null;
  const { data: options } = await db.from("question_vote_options").select("id, text_de, text_en, position")
    .eq("round_id", round.id).order("position");
  return { round, options: options ?? [] };
}

/** What a visitor may see: counts only after their own vote or once the week is over. */
async function publicState(db: ReturnType<typeof svc>, ipHash: string | null) {
  const cur = await latestRound(db);
  if (!cur) return { round: null };
  const closed = roundClosed(cur.round.ends_at);
  let votedOptionId: string | null = null;
  if (ipHash) {
    const { data } = await db.from("question_votes").select("option_id").eq("round_id", cur.round.id).eq("ip_hash", ipHash).maybeSingle();
    votedOptionId = data?.option_id ?? null;
  }
  let counts: Record<string, number> | null = null;
  if (resultsVisible(!!votedOptionId, closed)) {
    const { data: votes } = await db.from("question_votes").select("option_id").eq("round_id", cur.round.id).limit(100000);
    counts = tally(cur.options.map((o) => o.id), votes ?? []);
  }
  return { round: { id: cur.round.id, endsAt: cur.round.ends_at, closed }, options: cur.options, votedOptionId, counts };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ status: "invalid", errors: parsed.error.flatten().fieldErrors }, 400);
    const db = svc();
    const ip = clientIp(req);
    const ipHash = ip ? await hmac("vote-ip", ip) : null;

    if (parsed.data.action === "state") return json({ status: "ok", ...(await publicState(db, ipHash)) });

    if (parsed.data.action === "vote") {
      if (!ip || !ipHash) return json({ status: "no_ip" }, 400);
      const cur = await latestRound(db);
      if (!cur || !cur.options.some((o) => o.id === parsed.data.optionId)) return json({ status: "invalid" }, 400);
      if (roundClosed(cur.round.ends_at)) return json({ status: "closed", ...(await publicState(db, ipHash)) }, 409);
      const { error } = await db.from("question_votes").insert({
        round_id: cur.round.id, option_id: parsed.data.optionId, ip_hash: ipHash, net_hash: await hmac("vote-net", netPrefix(ip)),
      });
      if (error && error.code !== "23505") throw error;
      return json({ status: error ? "already" : "ok", ...(await publicState(db, ipHash)) });
    }

    if (!(await callerIsAdmin(req))) return json({ status: "forbidden" }, 403);
    const cur = await latestRound(db);
    if (!cur) return json({ status: "ok", round: null });
    const { data: votes } = await db.from("question_votes").select("option_id, net_hash, created_at").eq("round_id", cur.round.id).limit(100000);
    const all = votes ?? [];
    const nets = all.map((v) => v.net_hash);
    return json({
      status: "ok",
      round: { id: cur.round.id, startsAt: cur.round.starts_at, endsAt: cur.round.ends_at, closed: roundClosed(cur.round.ends_at) },
      options: cur.options,
      counts: tally(cur.options.map((o) => o.id), all),
      total: all.length,
      perHour: votesPerHour(all.map((v) => v.created_at)),
      topNetShare: topNetShare(nets),
      clusterWarning: clusterWarning(nets),
    });
  } catch (err) {
    console.error("question-vote error:", err);
    return json({ status: "error" }, 500);
  }
});
