import { describe, it, expect } from 'vitest';
import { aggregateCampaigns } from './campaign-stats';

describe('aggregateCampaigns', () => {
  it('counts sent and opened mails per campaign', () => {
    const r = aggregateCampaigns([
      { campaign_key: 'a', opened_at: null },
      { campaign_key: 'a', opened_at: '2026-11-12' },
      { campaign_key: 'b', opened_at: null },
    ]);
    expect(r).toEqual([{ key: 'a', sent: 2, opened: 1 }, { key: 'b', sent: 1, opened: 0 }]);
  });
});
