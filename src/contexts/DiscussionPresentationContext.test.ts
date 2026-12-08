import { describe, it, expect } from 'vitest';
import { resolveDiscussionPresentation } from './DiscussionPresentationContext';
import { resolveLayoutAlgorithm } from '@/lib/graph-algorithms';

describe('discussion presentation', () => {
  it('wedium slug yields the wedium presentation with 20 rings', () => {
    const p = resolveDiscussionPresentation('wedium');
    expect(p.presentation).toBe('wedium');
    expect(p.graph.visuals.ringCount).toBe(20);
  });
  it('no slug yields the showcase sim, not an event', () => {
    expect(resolveDiscussionPresentation().slug).toBe('showcase-sim');
    expect(resolveDiscussionPresentation('unknown').slug).toBe('showcase-sim');
  });
  it('unimplemented layouts fall back to disagreement-polar', () => {
    expect(resolveLayoutAlgorithm('force-cluster')).toBe('disagreement-polar');
  });
});
