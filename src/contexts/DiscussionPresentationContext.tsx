import { createContext, useContext } from 'react';
import type { DiscussionPresentation } from '@/config/events/types';
import { getEvent } from '@/config/events/registry';
import { SHOWCASE_SIM } from '@/config/simulation';

/** Presentation of the discussion currently rendered; set once by Discussion. */
export const DiscussionPresentationContext = createContext<DiscussionPresentation>(SHOWCASE_SIM);

/** Event slug -> its presentation; unknown or missing slugs use the showcase sim. */
export function resolveDiscussionPresentation(slug?: string): DiscussionPresentation {
  return (slug && getEvent(slug)) || SHOWCASE_SIM;
}

export const useDiscussionPresentation = () => useContext(DiscussionPresentationContext);
export const useWediumPresentation = () => useContext(DiscussionPresentationContext).presentation === 'wedium';

/** Graph visuals of the current discussion (rings, backdrop, node style). */
export const useGraphVisuals = () => useContext(DiscussionPresentationContext).graph.visuals;
