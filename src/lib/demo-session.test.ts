import { beforeEach, describe, expect, it } from 'vitest';
import {
  addDemoMessage, cannedReplyIndex, demoGraphOverlay, demoNudgeStage, demoOpinion, getDemoState,
  givePartnerRespect, postDemoOpinion, resetDemoSession, saveDemoRespect, setDemoDifference,
} from './demo-session';

describe('demo session', () => {
  beforeEach(() => { resetDemoSession(); });

  it('keeps the visitor opinion per topic and forgets it on reset', () => {
    const id = postDemoOpinion('topic-a', 'Meine Meinung zur Demo');
    expect(demoOpinion('topic-a')?.id).toBe(id);
    expect(demoOpinion('topic-b')).toBeNull();
    resetDemoSession();
    expect(demoOpinion('topic-a')).toBeNull();
  });

  it('rotates through the ten canned replies and wraps on the eleventh', () => {
    expect(cannedReplyIndex(1)).toBe(0);
    expect(cannedReplyIndex(10)).toBe(9);
    expect(cannedReplyIndex(11)).toBe(0);
  });

  it('guides from rating to chatting', () => {
    expect(demoNudgeStage(getDemoState())).toBeNull();
    postDemoOpinion('t', 'Meine Meinung zur Demo');
    expect(demoNudgeStage(getDemoState())).toBe('rate');
    setDemoDifference('bot', 8);
    expect(demoNudgeStage(getDemoState())).toBe('chat');
    addDemoMessage('bot', true, 'Hallo');
    expect(demoNudgeStage(getDemoState())).toBeNull();
  });

  it('gives bridge points as respect times difference, to the one who was rated', () => {
    const own = postDemoOpinion('t', 'Meine Meinung zur Demo');
    setDemoDifference('bot', 8);
    expect(demoGraphOverlay(getDemoState()).ratings).toEqual([
      { opinionA: own, opinionB: 'bot', empathy: 0, disagreement: 8, isSynthetic: true },
    ]);
    addDemoMessage('bot', true, 'Hallo');
    addDemoMessage('bot', false, 'Antwort');
    saveDemoRespect('bot', { empathy: 60, disagreement: 8, messageCount: 0 });
    expect(givePartnerRespect('bot')).toBe(70);
    const { points, ratings } = demoGraphOverlay(getDemoState());
    expect(points.get('bot')).toBe(48); // 6 respect × 8 difference
    expect(points.get(own)).toBe(35); // 7 respect × default difference 5
    expect(ratings[0].isSynthetic).toBeUndefined();
    expect(ratings[0].empathy).toBe(6.5);
  });
});
