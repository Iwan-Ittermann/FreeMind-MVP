import type { GraphLayoutAlgorithm } from '@/config/events/types';

/** Layout strategies the renderer implements today; others fall back to the default. */
export const IMPLEMENTED_LAYOUTS: readonly GraphLayoutAlgorithm[] = ['disagreement-polar'];
export const DEFAULT_LAYOUT: GraphLayoutAlgorithm = 'disagreement-polar';

export function resolveLayoutAlgorithm(requested?: GraphLayoutAlgorithm): GraphLayoutAlgorithm {
  if (requested && IMPLEMENTED_LAYOUTS.includes(requested)) return requested;
  if (requested) console.warn(`[graph] layout "${requested}" not implemented, using ${DEFAULT_LAYOUT}`);
  return DEFAULT_LAYOUT;
}
