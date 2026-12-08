// Optional contact channels (e-mail now; telegram/whatsapp once connected).
// Actions: add (needs the signed-in event account + its passphrase), confirm (token
// from the confirmation link), list, remove, resend (admin).
// A channel hangs on the passphrase HMAC, never on an event identity; messages
// carry only the event name and a link, never opinion texts.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { passphraseToEmail } from "../_shared/passphrase.ts";
import { requireUser } from "../_shared/require-user.ts";
import { callerIsAdmin } from "../_shared/admin-role.ts";
import { loadTemplate } from "../_shared/email-template-store.ts";
import {
  addressHash, decryptAddress, encryptAddress, masterKeyHash, randomToken, tokenHash,
} from "../_shared/contact-crypto.ts";
import { CHANNEL_CONFIRM_HOURS, isExpired, isValidEmail, isValidSlug, LIVE_CHANNEL_KINDS } from "../_shared/event-join.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SITE_URL = Deno.env.get("SITE_URL") ?? "https://freemind.chat";
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function eventInfo(slug: string) {
  const { data: ev } = await supabase.from("events").select("title").eq("slug", slug).maybeSingle();
  const { data: s } = await supabase.from("app_settings").select("key, value")
    .in("key", [`${slug}_question_de`, `${slug}_date_de`]);
  const m = Object.fromEntries((s ?? []).map((r: { key: string; value: string }) => [r.key, r.value]));
  return { title: ev?.title ?? slug, eventQuestion: m[`${slug}_question_de`] ?? "", eventDate: m[`${slug}_date_de`] ?? "" };
}

async function sendMail(templateName: string, to: string, idempotencyKey: string, data: Record<string, string>, fallback: { subject: string; heading: string; body: string }) {
  const tpl = await loadTemplate(supabase, templateName, data, fallback);
  const res = await fetch(`${SUPABASE_URL}/functions/v1/send-transactional-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SERVICE_ROLE}` },
    body: JSON.stringify({ templateName, recipientEmail: to, idempotencyKey, templateData: { ...tpl, ...data } }),
  });
  if (!res.ok) throw new Error(`mail ${res.status}: ${await res.text()}`);
}

async function sendConfirm(channelId: string, slug: string, address: string, language: string) {
  const token = randomToken();
  await supabase.from("contact_channels").update({
    confirm_token_hash: await tokenHash(token),
    confirm_expires_at: new Date(Date.now() + CHANNEL_CONFIRM_HOURS * 3600_000).toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("id", channelId);
  const info = await eventInfo(slug);
  const confirmUrl = `${SITE_URL}/${slug}/confirm?c=${encodeURIComponent(token)}`;
  const en = language === "en";
  await sendMail("event-channel-confirm", address, `event-channel-confirm-${channelId}-${token.slice(0, 8)}`,
    { confirmUrl, eventTitle: info.title, eventQuestion: info.eventQuestion, eventDate: info.eventDate },
    en
      ? { subject: `Confirm your contact for ${info.title}`, heading: "One click to confirm", body: `Please confirm this address. Afterwards you will receive your passphrase and a one-click login.\n\n[Confirm](${confirmUrl})` }
      : { subject: `Bestätige deinen Kontakt für ${info.title}`, heading: "Ein Klick zur Bestätigung", body: `Bitte bestätige diese Adresse. Danach bekommst du deine Passphrase und einen 1-Klick-Zugang.\n\n[Bestätigen](${confirmUrl})` });
}

async function sendAccess(channelId: string, slug: string, address: string, passphrase: string, language: string, idempotencySuffix = "") {
  const info = await eventInfo(slug);
  const goUrl = `${SITE_URL}/${slug}/confirm?p=${encodeURIComponent(passphrase)}`;
  const en = language === "en";
  await sendMail("event-access", address, `event-access-${channelId}-${slug}${idempotencySuffix}`,
    { passphrase, goUrl, eventTitle: info.title, eventQuestion: info.eventQuestion, eventDate: info.eventDate },
    en
      ? { subject: `Your access to ${info.title}`, heading: "You're in", body: `Your passphrase: \`${passphrase}\`\n\nThe same passphrase works for every freemind event; each event keeps a separate identity.\n\n[Open the discussion](${goUrl})` }
      : { subject: `Dein Zugang zu ${info.title}`, heading: "Du bist dabei", body: `Deine Passphrase: \`${passphrase}\`\n\nDieselbe Passphrase gilt für alle freemind-Events; jedes Event hat trotzdem eine eigene Identität.\n\n[Zur Diskussion](${goUrl})` });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ status: "error" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === "confirm") {
      if (typeof body.token !== "string" || body.token.length < 16 || body.token.length > 64) return json({ status: "invalid" }, 400);
      const { data: ch } = await supabase.from("contact_channels")
        .select("id, address_enc, confirm_expires_at, language, pending_access_enc, pending_event_slug")
        .eq("confirm_token_hash", await tokenHash(body.token)).maybeSingle();
      if (!ch) return json({ status: "invalid" });
      if (isExpired(ch.confirm_expires_at)) return json({ status: "expired" });
      // Token is single-use: cleared together with the pending access secret.
      await supabase.from("contact_channels").update({
        confirmed_at: new Date().toISOString(), confirm_token_hash: null, confirm_expires_at: null,
        unsubscribed_at: null, pending_access_enc: null, pending_event_slug: null,
      }).eq("id", ch.id);
      if (ch.pending_access_enc && ch.pending_event_slug && ch.address_enc) {
        await sendAccess(ch.id, ch.pending_event_slug, await decryptAddress(ch.address_enc), await decryptAddress(ch.pending_access_enc), ch.language);
      }
      return json({ status: "ok", eventSlug: ch.pending_event_slug });
    }

    if (action === "resend") {
      if (!(await callerIsAdmin(req))) return json({ status: "forbidden" }, 403);
      const { data: link } = await supabase.from("contact_channel_events").select("channel_id, event_slug")
        .eq("event_signup_id", body.signupId).maybeSingle();
      if (!link) return json({ status: "no_channel" });
      const { data: ch } = await supabase.from("contact_channels").select("id, kind, address_enc, confirmed_at, unsubscribed_at, language").eq("id", link.channel_id).maybeSingle();
      if (!ch || ch.unsubscribed_at || ch.kind !== "email" || !ch.address_enc) return json({ status: "no_channel" });
      if (ch.confirmed_at) {
        const { data: signup } = await supabase.from("event_signups").select("passphrase")
          .eq("id", body.signupId).eq("event_slug", link.event_slug).eq("legacy_table", "native").maybeSingle();
        if (!signup?.passphrase) return json({ status: "no_passphrase" });
        // A fresh idempotency suffix makes this an explicit admin resend.
        await sendAccess(ch.id, link.event_slug, await decryptAddress(ch.address_enc), signup.passphrase, ch.language, `-admin-${randomToken().slice(0, 12)}`);
        return json({ status: "ok" });
      }
      // Pending access secret (if any) is still stored, so the new link delivers it.
      await sendConfirm(ch.id, link.event_slug, await decryptAddress(ch.address_enc), ch.language);
      return json({ status: "ok" });
    }

    // Everything else needs the signed-in event account and its passphrase.
    const slug = body.eventSlug;
    const phrase = typeof body.passphrase === "string" ? body.passphrase.trim().toLowerCase() : "";
    if (!isValidSlug(slug) || !phrase) return json({ status: "invalid" }, 400);
    const userId = await requireUser(req);
    if (!userId) return json({ status: "unauthorized" }, 401);
    const { data: u } = await supabase.auth.admin.getUserById(userId);
    if (u?.user?.email !== passphraseToEmail(phrase, slug)) return json({ status: "unauthorized" }, 401);
    const mk = await masterKeyHash(phrase);
    const { data: signup } = await supabase.from("event_signups").select("id").eq("event_slug", slug).eq("auth_user_id", userId).maybeSingle();
    if (!signup) return json({ status: "not_joined" }, 403);

    if (action === "list") {
      const { data } = await supabase.from("contact_channels").select("kind, confirmed_at, unsubscribed_at").eq("master_key_hash", mk);
      return json({ status: "ok", channels: (data ?? []).map((c) => ({ kind: c.kind, confirmed: !!c.confirmed_at && !c.unsubscribed_at })) });
    }

    if (action === "remove") {
      await supabase.from("contact_channels").delete().eq("master_key_hash", mk).eq("kind", body.kind);
      return json({ status: "ok" });
    }

    if (action === "access") {
      const { data: ch } = await supabase.from("contact_channels").select("id, address_enc, confirmed_at, unsubscribed_at, language")
        .eq("master_key_hash", mk).eq("kind", "email").maybeSingle();
      if (!ch?.confirmed_at || ch.unsubscribed_at || !ch.address_enc) return json({ status: "no_channel" });
      await sendAccess(ch.id, slug, await decryptAddress(ch.address_enc), phrase, ch.language);
      return json({ status: "ok" });
    }

    if (action === "add") {
      const kind = body.kind;
      if (!(LIVE_CHANNEL_KINDS as readonly string[]).includes(kind)) return json({ status: "unavailable" }, 400);
      if (!isValidEmail(body.address)) return json({ status: "invalid_address" }, 400);
      const address = body.address.trim().toLowerCase();
      const language = body.language === "en" ? "en" : "de";
      const aHash = await addressHash(kind, address);
      const { data: existing } = await supabase.from("contact_channels").select("id, address_hash, confirmed_at")
        .eq("master_key_hash", mk).eq("kind", kind).maybeSingle();
      let channelId: string;
      if (existing && existing.address_hash === aHash) {
        channelId = existing.id; // idempotent
      } else if (existing) {
        await supabase.from("contact_channels").update({
          address_enc: await encryptAddress(address), address_hash: aHash, confirmed_at: null, unsubscribed_at: null, language,
        }).eq("id", existing.id);
        channelId = existing.id;
      } else {
        const { data: ins, error } = await supabase.from("contact_channels").insert({
          master_key_hash: mk, kind, address_enc: await encryptAddress(address), address_hash: aHash, language,
        }).select("id").single();
        if (error) throw error;
        channelId = ins.id;
      }
      await supabase.from("contact_channel_events").upsert(
        { channel_id: channelId, event_slug: slug, event_signup_id: signup.id }, { onConflict: "channel_id,event_slug" });
      const { data: fresh } = await supabase.from("contact_channels").select("confirmed_at").eq("id", channelId).single();
      if (fresh?.confirmed_at) {
        await sendAccess(channelId, slug, address, phrase, language);
        return json({ status: "already_confirmed" });
      }
      await supabase.from("contact_channels").update({
        pending_access_enc: await encryptAddress(phrase), pending_event_slug: slug,
      }).eq("id", channelId);
      await sendConfirm(channelId, slug, address, language);
      return json({ status: "confirm_sent" });
    }

    return json({ status: "invalid" }, 400);
  } catch (err) {
    console.error("contact-channel error:", err);
    return json({ status: "error" }, 500);
  }
});
