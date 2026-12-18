import { createContext, useContext } from 'react';
import type { DiscussionPresentation } from '@/config/events/types';
import { getEvent, defaultGraph } from '@/config/events/registry';
import { useFreeMindTheme } from '@/themes/ThemeContext';
import { SHOWCASE_SIM } from '@/config/simulation';

/** Presentation of the discussion currently rendered; set once by Discussion. */
export const DiscussionPresentationContext = createContext<DiscussionPresentation>(SHOWCASE_SIM);

/** Event slug -> its presentation; unknown or missing slugs use the showcase sim. */
export function resolveDiscussionPresentation(slug?: string): DiscussionPresentation {
  return slug ? getEvent(slug) ?? { slug, presentation: 'default', graph: defaultGraph } : SHOWCASE_SIM;
}

export const useDiscussionPresentation = () => useContext(DiscussionPresentationContext);
export const useWediumPresentation = () => useFreeMindTheme() === 'gradient';

/** Graph visuals of the current discussion (rings, backdrop, node style). */
export function useGraphVisuals() {
  const base = useContext(DiscussionPresentationContext).graph.visuals;
  const gradient = useFreeMindTheme() === 'gradient';
  return gradient
    ? { ...base, background: 'wedium-rings' as const, nodeStyle: 'wedium-avatars' as const, ringCount: 20 }
    : { ...base, background: 'cosmic-eye' as const, nodeStyle: 'signal-dots' as const, ringCount: 10 };
}
