import { describe, it, expect } from 'vitest';
import { swipeSide, listSide, sliderDifference, dragDifference, shouldRequest, requestThreshold, opinionQueue, type QueueInput } from './swipe-opinions';

const queue = (input: Partial<QueueInput>) => opinionQueue({
  opinions: [], own: null, ratings: new Map(), excluded: new Set(), skipped: new Set(), counts: new Map(), seed: 123, ...input,
}).map((o) => o.id);

describe('swipe rules', () => {
  it('right means agreement and left disagreement', () => {
    expect(sliderDifference(10)).toBe(0);
    expect(swipeSide(sliderDifference(10))).toBe('right');
    expect(swipeSide(sliderDifference(0))).toBe('left');
    expect(swipeSide(dragDifference(120))).toBe('right');
    expect(swipeSide(dragDifference(-120))).toBe('left');
  });
  it('grades a drag by distance and never leaves the 0–10 scale', () => {
    expect(dragDifference(0)).toBe(5);
    expect(dragDifference(60)).toBe(3);
    expect(dragDifference(900)).toBe(0);
    expect(dragDifference(-900)).toBe(10);
  });
  it('neutral has no destination or request', () => {
    expect(swipeSide(5)).toBeNull();
    expect(shouldRequest(5, 1)).toBe(false);
    expect(listSide(5, null)).toBeNull();
  });
  it('uses the admin threshold symmetrically', () => {
    expect(shouldRequest(3, 3)).toBe(false);
    expect(shouldRequest(2, 3)).toBe(true);
    expect(shouldRequest(8, 3)).toBe(true);
    expect(requestThreshold(NaN)).toBe(1);
  });
  it('moves a changed rating between the lists', () => {
    expect(listSide(2, 9)).toBe('right');
    expect(listSide(9, 2)).toBe('left');
  });
  it('keeps a conversation listed when nobody rated it or the rating became neutral', () => {
    expect(listSide(undefined, 1)).toBe('right');
    expect(listSide(5, 8)).toBe('left');
    expect(listSide(undefined, null, true)).toBe('left');
  });
});

describe('opinion queue', () => {
  it('excludes own, rated, reported and hidden opinions, and defers skips', () => {
    const opinions = [{ id: 'own', text: '' }, { id: 'rated', text: '' }, { id: 'reported', text: '' }, { id: 'hidden', text: '', visible: false }, { id: 'skip', text: '' }, { id: 'fresh', text: '' }];
    expect(queue({ opinions, own: 'own', ratings: new Map([['rated', 0]]), excluded: new Set(['reported']), skipped: new Set(['skip']) })).toEqual(['fresh', 'skip']);
  });
  it('prioritizes under-rated opinions', () => {
    expect(queue({ opinions: [{ id: 'busy', text: '' }, { id: 'quiet', text: '' }], counts: new Map([['busy', 20]]) })[0]).toBe('quiet');
  });
  it('alternates likely agreement and disagreement among similarly rated opinions', () => {
    const opinions = ['a', 'b', 'c', 'd'].map((id) => ({ id, text: '' }));
    const counts = new Map([['a', 1], ['b', 2], ['c', 3], ['d', 4]]);
    const leaning = new Map([['a', 1], ['b', 2], ['c', 8], ['d', 9]]);
    expect(queue({ opinions, counts, leaning })).toEqual(['a', 'c', 'b', 'd']);
  });
});
