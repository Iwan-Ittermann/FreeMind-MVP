import { describe, expect, it } from 'vitest';
import { canBulkSend, EVENT_TOOLS, sortTemplateKeys } from './event-tools';

describe('event tools config', () => {
  it('never offers bulk sends for the per-person reply reminder or the disabled final day', () => {
    const meta = EVENT_TOOLS.wedium.templates!;
    expect(canBulkSend(meta['wedium-reply-reminder'])).toBe(false);
    expect(canBulkSend(meta['campaign-wedium-final-day'])).toBe(false);
    expect(canBulkSend(meta['campaign-wedium-start'])).toBe(true);
  });
  it('keeps daily reports on the August test only', () => {
    expect(EVENT_TOOLS.berlin.dailyReports).toBe(true);
    expect(EVENT_TOOLS.wedium.dailyReports).toBeFalsy();
  });
  it('sorts templates by journey order with unknown keys last', () => {
    expect(sortTemplateKeys(['x', 'signup-welcome', 'signup-confirm'], EVENT_TOOLS.berlin.templates!)).toEqual(['signup-confirm', 'signup-welcome', 'x']);
  });
});
