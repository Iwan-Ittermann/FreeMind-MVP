import { describe, it, expect } from 'vitest';
import { swipeSide, sliderDifference, shouldRequest, requestThreshold, opinionQueue } from './swipe-opinions';
describe('swipe rules', () => {
 it('right means agreement and left disagreement', () => { expect(sliderDifference(10)).toBe(0); expect(swipeSide(sliderDifference(10))).toBe('right'); expect(swipeSide(sliderDifference(0))).toBe('left'); });
 it('neutral has no destination or request', () => { expect(swipeSide(5)).toBeNull(); expect(shouldRequest(5,1)).toBe(false); });
 it('uses the admin threshold symmetrically', () => { expect(shouldRequest(3,3)).toBe(false); expect(shouldRequest(2,3)).toBe(true); expect(shouldRequest(8,3)).toBe(true); expect(requestThreshold(NaN)).toBe(1); });
 it('excludes own, rated, reported and hidden opinions, and defers skips', () => { const ops=[{id:'own',text:'own'},{id:'rated',text:'rated'},{id:'reported',text:'reported'},{id:'hidden',text:'hidden',visible:false},{id:'skip',text:'skip'},{id:'fresh',text:'fresh'}]; expect(opinionQueue(ops,'own',new Map([['rated',0]]),new Set(['reported']),new Set(['skip']),new Map(),123).map(o=>o.id)).toEqual(['fresh','skip']); });
 it('prioritizes under-rated opinions deterministically', () => { const ops=[{id:'busy',text:'busy'},{id:'quiet',text:'quiet'}]; expect(opinionQueue(ops,null,new Map(),new Set(),new Set(),new Map([['busy',20]]),123)[0].id).toBe('quiet'); });
 it('moves a changed rating between the lists', () => { expect(swipeSide(2)).toBe('right'); expect(swipeSide(9)).toBe('left'); });
});
