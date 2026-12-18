import type { DiscussionPresentation } from './events/types';
import { defaultGraph } from './events/registry';

/**
 * The single showcase simulation (AI dataset) shown on / and /go previews.
 * It is not an event: it only describes how the shared renderer presents it,
 * so global design changes reach it like any event.
 */
export const SHOWCASE_SIM: DiscussionPresentation & { dataset: 'ai'; speed: number } = {
  slug: 'showcase-sim',
  presentation: 'default',
  graph: defaultGraph,
  dataset: 'ai',
  speed: 180,
};
