import { describe, expect, it } from 'vitest';
import { clampFakeNodeCount, cleanFakeTexts } from './fake-node-count';

describe('fake node generation limits', () => {
  it('caps requests above 50 at 50', () => expect(clampFakeNodeCount(80)).toBe(50));
  it('rejects zero, negatives and fractions', () => {
    expect(clampFakeNodeCount(0)).toBeNull();
    expect(clampFakeNodeCount(-3)).toBeNull();
    expect(clampFakeNodeCount(2.5)).toBeNull();
  });
  it('drops duplicates and never returns more than requested', () => {
    expect(cleanFakeTexts(['A', 'a', ' ', 'B', 'C'], 2)).toEqual(['A', 'B']);
  });
});
