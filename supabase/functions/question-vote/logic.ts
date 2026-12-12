/** Pure rules of the weekly "next question" vote; the database enforces one vote per connection. */

export const ROUND_DAYS = 7;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 4;
/** Monitor: warn once this many votes exist and one network holds this share. */
export const CLUSTER_MIN_VOTES = 10;
export const CLUSTER_SHARE = 0.4;

export const roundClosed = (endsAt: string, now = Date.now()): boolean => new Date(endsAt).getTime() <= now;

/** Bars stay hidden until the visitor has voted or the round is over. */
export const resultsVisible = (hasVoted: boolean, closed: boolean): boolean => hasVoted || closed;

/** Network a connection belongs to: /24 for IPv4, /48 for IPv6. */
export function netPrefix(ip: string): string {
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":");
  return ip.split(".").slice(0, 3).join(".");
}

export function tally(optionIds: string[], votes: { option_id: string }[]): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(optionIds.map((id) => [id, 0]));
  for (const v of votes) if (v.option_id in counts) counts[v.option_id]++;
  return counts;
}

/** Share of all votes that came from the single busiest network. */
export function topNetShare(netHashes: string[]): number {
  if (!netHashes.length) return 0;
  const per = new Map<string, number>();
  for (const h of netHashes) per.set(h, (per.get(h) ?? 0) + 1);
  return Math.max(...per.values()) / netHashes.length;
}

export const clusterWarning = (netHashes: string[]): boolean =>
  netHashes.length >= CLUSTER_MIN_VOTES && topNetShare(netHashes) >= CLUSTER_SHARE;

/** Votes per hour, oldest first, for the admin monitor. */
export function votesPerHour(createdAt: string[]): { hour: string; count: number }[] {
  const per = new Map<string, number>();
  for (const c of createdAt) { const h = c.slice(0, 13) + ":00:00Z"; per.set(h, (per.get(h) ?? 0) + 1); }
  return [...per.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([hour, count]) => ({ hour, count }));
}
