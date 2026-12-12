import { describe, expect, it } from 'vitest';
import { archivedEvents, currentQuestionTarget, joinTarget, percentages, remaining, winnerId } from './featured';
import type { EventConfig } from '@/config/events/types';

const ev = (over: Partial<EventConfig>): EventConfig => ({
  slug: 'x', title: 'X', routes: { landing: '/x', discussion: '/x/go', confirm: '/x/confirm', admin: '/admin/x' },
  timeline: {}, ...over,
} as EventConfig);

describe('current question', () => {
  it('sends new visitors to the join page of a dashboard event and returning devices to the discussion', () => {
    const e = ev({ slug: 'klima', phase: 'live', routes: { landing: '/klima', discussion: '/klima/go', confirm: '', admin: '' } });
    expect(joinTarget(e, false)).toBe('/klima/join');
    expect(joinTarget(e, true)).toBe('/klima/go');
  });

  it('never links the start page to itself', () => {
    expect(joinTarget(ev({ routes: { landing: '/', discussion: '/berlin/go', confirm: '', admin: '' } }), false)).toBe('/berlin/go');
  });
});

describe('link to the current question from subpages', () => {
  it('falls back to the start page when no question is labelled', () => {
    expect(currentQuestionTarget(null, true)).toBe('/');
    expect(currentQuestionTarget(ev({ slug: 'klima', phase: 'live' }), true)).toBe('/x/go');
  });
});

describe('archive', () => {
  it('lists finished events only, without drafts and without the current question', () => {
    const events = [
      ev({ slug: 'old', timeline: { endsAt: '2026-11-15' } }),
      ev({ slug: 'done', phase: 'ended' }),
      ev({ slug: 'now', phase: 'ended' }),
      ev({ slug: 'draft', phase: 'draft', timeline: { endsAt: '2026-01-01' } }),
      ev({ slug: 'running', timeline: { endsAt: '2027-01-01' } }),
    ];
    expect(archivedEvents(events, '2026-12-12', 'now').map((e) => e.slug)).toEqual(['old', 'done']);
  });
});

describe('vote display', () => {
  it('shows remaining days and hours and never goes negative', () => {
    const now = Date.parse('2026-12-12T12:00:00Z');
    expect(remaining('2026-12-15T16:30:00Z', now)).toEqual({ days: 3, hours: 4 });
    expect(remaining('2026-12-01T00:00:00Z', now)).toEqual({ days: 0, hours: 0 });
  });

  it('turns counts into percentages', () => {
    expect(percentages({ a: 3, b: 1 })).toEqual({ a: 75, b: 25 });
    expect(percentages({ a: 0, b: 0 })).toEqual({ a: 0, b: 0 });
  });

  it('names a winner only when one question leads alone', () => {
    expect(winnerId({ a: 3, b: 1 })).toBe('a');
    expect(winnerId({ a: 2, b: 2 })).toBeNull();
    expect(winnerId({ a: 0, b: 0 })).toBeNull();
  });
});
