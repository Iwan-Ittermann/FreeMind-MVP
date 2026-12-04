export interface CampaignStat { key: string; sent: number; opened: number }

/** Counts sent/opened mails per campaign key, sorted by volume. */
export function aggregateCampaigns(sends: { campaign_key: string; opened_at: string | null }[]): CampaignStat[] {
  const map = new Map<string, CampaignStat>();
  for (const s of sends) {
    const st = map.get(s.campaign_key) ?? { key: s.campaign_key, sent: 0, opened: 0 };
    st.sent += 1;
    if (s.opened_at) st.opened += 1;
    map.set(s.campaign_key, st);
  }
  return [...map.values()].sort((a, b) => b.sent - a.sent || a.key.localeCompare(b.key));
}
