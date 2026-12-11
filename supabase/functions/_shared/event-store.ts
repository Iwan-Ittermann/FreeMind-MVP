// Compatibility boundary for historic funnels. All queries use the unified tables;
// API ids remain legacy_id until the old dashboards and mailed links are retired.
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export type HistoricEvent = "berlin" | "wedium" | "gutefrage";
const SIGNUP_SOURCE = { berlin: "signups", wedium: "wedium_signups", gutefrage: "gutefrage_signups" } as const;
const ATTRIBUTION_FIELDS = ["post_id", "utm_source", "utm_medium", "utm_campaign", "utm_content", "analytics_id"];
const PREFERENCE_FIELDS = ["daily_report_opt_in", "notification_digest_opt_in"];
type Row = Record<string, unknown>;

export function historicSignupRow(event: HistoricEvent, row: Row): Row {
  const result = { ...row };
  const attribution = { ...(result.attribution as Row | undefined) };
  const prefs = { ...(result.prefs as Row | undefined) };
  for (const key of ATTRIBUTION_FIELDS) {
    if (key in result) { attribution[key] = result[key]; delete result[key]; }
  }
  for (const key of PREFERENCE_FIELDS) {
    if (key in result) { prefs[key] = result[key]; delete result[key]; }
  }
  if (event === "gutefrage") attribution.post_id ??= "unattributed";
  if (event === "berlin") {
    prefs.daily_report_opt_in ??= true;
    prefs.notification_digest_opt_in ??= true;
  }
  const legacyId = result.id ?? crypto.randomUUID();
  delete result.id;
  return { ...result, event_slug: event, legacy_table: SIGNUP_SOURCE[event], legacy_id: legacyId, attribution, prefs };
}

export function eventSignups(client: SupabaseClient, event: HistoricEvent) {
  const scope = <T extends { eq(column: string, value: unknown): T }>(query: T) =>
    query.eq("event_slug", event).eq("legacy_table", SIGNUP_SOURCE[event]);
  return {
    select(columns: string, options?: { count?: "exact"; head?: boolean }) {
      return scope(client.from("event_signups").select(columns, options));
    },
    insert(row: Row) { return client.from("event_signups").insert(historicSignupRow(event, row)); },
    // Existing updates touch access fields only; original attribution/preferences must survive retries.
    update(row: Row) { return scope(client.from("event_signups").update(row)); },
    delete() { return scope(client.from("event_signups").delete()); },
  };
}

export function eventParticipants(client: SupabaseClient, event: "berlin" | "wedium") {
  return {
    insert(row: Row) { return client.from("event_participants").insert({ ...row, event_slug: event }); },
    upsert(row: Row, _options?: { onConflict?: string }) {
      return client.from("event_participants").upsert({ ...row, event_slug: event }, { onConflict: "event_slug,user_id" });
    },
  };
}

export function eventCampaigns(client: SupabaseClient, event: "berlin" | "wedium") {
  const source = event === "berlin" ? "campaign_sends" : "wedium_campaign_sends";
  return {
    select(columns: string) {
      return client.from("event_campaign_sends").select(columns).eq("event_slug", event).eq("legacy_table", source);
    },
    update(row: Row) {
      return client.from("event_campaign_sends").update(row).eq("event_slug", event).eq("legacy_table", source);
    },
    upsert(row: Row, _options?: { onConflict?: string }) {
      return client.rpc("record_event_campaign_delivery", {
        _event_slug: event, _campaign_key: row.campaign_key,
        _signup_id: row.signup_id, _recipient_email: row.recipient_email,
      });
    },
  };
}