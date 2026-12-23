import type { Opinion } from '@/types/graph';
export type SwipeSide = 'left' | 'right';
export function swipeSide(difference: number): SwipeSide | null { return difference === 5 ? null : difference > 5 ? 'left' : 'right'; }
export function sliderDifference(agreement: number): number { return 10 - Math.round(Math.max(0, Math.min(10, agreement))); }
export function requestThreshold(value: unknown): number { return typeof value === 'number' && Number.isFinite(value) ? Math.max(1, Math.min(5, Math.round(value))) : 1; }
export function shouldRequest(difference: number, threshold: number): boolean { return Math.abs(difference - 5) >= requestThreshold(threshold); }
function hash(id: string, seed: number) { let v = seed; for (const c of id) v = Math.imul(v ^ c.charCodeAt(0), 16777619); return v >>> 0; }
export function opinionQueue(opinions: Opinion[], own: string | null, ratings: Map<string, number>, excluded: Set<string>, skipped: Set<string>, counts: Map<string, number>, seed: number): Opinion[] {
 const skipOrder = new Map([...skipped].map((id,index)=>[id,index]));
 return opinions.filter(o => o.id !== own && o.visible !== false && !['Soft-Deleted','In-Review'].includes(o.status ?? '') && !ratings.has(o.id) && !excluded.has(o.id)).sort((a,b) => Number(skipped.has(a.id))-Number(skipped.has(b.id)) || (skipped.has(a.id) && skipped.has(b.id) ? skipOrder.get(a.id)!-skipOrder.get(b.id)! : 0) || (counts.get(a.id) ?? 0)-(counts.get(b.id) ?? 0) || hash(a.id,seed)-hash(b.id,seed));
}
