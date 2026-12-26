import type { Opinion } from '@/types/graph';

export type SwipeSide = 'left' | 'right';

/** Difference 0 (full agreement) … 10 (full disagreement); 5 is neutral and has no side. */
export function swipeSide(difference: number): SwipeSide | null {
  return difference === 5 ? null : difference > 5 ? 'left' : 'right';
}

/**
 * Chat list a person belongs to. The own rating wins; without one, or after a change to
 * neutral, the conversation stays where its request put it so it never disappears.
 */
export function listSide(rating: number | undefined, requestDifference: number | null | undefined, hasChat = false): SwipeSide | null {
  const own = rating === undefined ? null : swipeSide(rating);
  const request = requestDifference == null ? null : swipeSide(requestDifference);
  return own ?? request ?? (hasChat ? 'left' : null);
}

export function sliderDifference(agreement: number): number {
  return 10 - Math.round(Math.max(0, Math.min(10, agreement)));
}

/** Pixels per rating step while dragging: 150px to either side is the full scale. */
const DRAG_STEP = 30;
export function dragDifference(offset: number): number {
  return 5 - Math.max(-5, Math.min(5, Math.round(offset / DRAG_STEP)));
}

export function requestThreshold(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(1, Math.min(5, Math.round(value))) : 1;
}
export function shouldRequest(difference: number, threshold: number): boolean {
  return Math.abs(difference - 5) >= requestThreshold(threshold);
}

function hash(id: string, seed: number) {
  let v = seed;
  for (const c of id) v = Math.imul(v ^ c.charCodeAt(0), 16777619);
  return v >>> 0;
}

/** Looks this far ahead for a contrasting opinion, so little-rated ones still come first. */
const MIX_WINDOW = 3;
function mixLeanings(ids: Opinion[], leaning: Map<string, number>): Opinion[] {
  const rest = [...ids];
  const mixed: Opinion[] = [];
  let last: SwipeSide | null = null;
  while (rest.length) {
    const side = (o: Opinion) => (leaning.has(o.id) ? swipeSide(leaning.get(o.id)!) : null);
    const contrast = last ? rest.slice(0, MIX_WINDOW).findIndex((o) => side(o) && side(o) !== last) : -1;
    const [next] = rest.splice(Math.max(0, contrast), 1);
    last = side(next) ?? last;
    mixed.push(next);
  }
  return mixed;
}

export interface QueueInput {
  opinions: Opinion[];
  own: string | null;
  ratings: Map<string, number>;
  /** Reported or blocked by the viewer. */
  excluded: Set<string>;
  /** In skip order; skipped opinions return after everything else. */
  skipped: Set<string>;
  /** How many ratings each opinion has received. */
  counts: Map<string, number>;
  /** Average difference each opinion has received from others. */
  leaning?: Map<string, number>;
  seed: number;
}

export function opinionQueue({ opinions, own, ratings, excluded, skipped, counts, leaning = new Map(), seed }: QueueInput): Opinion[] {
  const eligible = opinions.filter((o) =>
    o.id !== own && o.visible !== false && !['Soft-Deleted', 'In-Review'].includes(o.status ?? '') && !ratings.has(o.id) && !excluded.has(o.id));
  const fresh = eligible
    .filter((o) => !skipped.has(o.id))
    .sort((a, b) => (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0) || hash(a.id, seed) - hash(b.id, seed));
  const byId = new Map(eligible.map((o) => [o.id, o]));
  const later = [...skipped].flatMap((id) => byId.get(id) ?? []);
  return [...mixLeanings(fresh, leaning), ...later];
}
