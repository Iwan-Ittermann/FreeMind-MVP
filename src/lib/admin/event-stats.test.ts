import { describe, expect, it } from 'vitest';
import { aggregateEventStats } from './event-stats';

describe('master dashboard event stats', () => {
  it('excludes test signups from counts', () => {
    const r = aggregateEventStats(
      [{ event_slug: 'gutefrage', confirmed_at: 'x', is_test: true }, { event_slug: 'gutefrage', confirmed_at: null, is_test: false }],
      [], [],
    );
    expect(r.gutefrage.signups).toBe(1);
    expect(r.gutefrage.confirmed).toBe(0);
  });
  it('keeps events separate', () => {
    const r = aggregateEventStats(
      [{ event_slug: 'berlin', confirmed_at: 'x', is_test: false }],
      [{ event_slug: 'wedium' }],
      [{ event_slug: 'wedium', opened_at: 'x' }, { event_slug: 'wedium', opened_at: null }],
    );
    expect(r.berlin.confirmed).toBe(1);
    expect(r.berlin.participants).toBe(0);
    expect(r.wedium).toEqual({ signups: 0, confirmed: 0, participants: 1, mailsSent: 2, mailsOpened: 1 });
  });
});
