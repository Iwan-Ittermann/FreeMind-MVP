/** Hard server-side limit for AI-generated fake nodes per request. */
export const MAX_FAKE_NODES = 50;

/** Clamp a requested count to 1..MAX_FAKE_NODES; returns null when not a positive integer. */
export function clampFakeNodeCount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) return null;
  return Math.min(value, MAX_FAKE_NODES);
}

/** Keep distinct, non-empty, trimmed texts (max 280 chars), at most `count`. */
export function cleanFakeTexts(texts: unknown, count: number): string[] {
  if (!Array.isArray(texts)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of texts) {
    if (typeof raw !== 'string') continue;
    const text = raw.trim().slice(0, 280);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= count) break;
  }
  return out;
}
