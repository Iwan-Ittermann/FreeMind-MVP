import { describe, expect, it } from 'vitest';
import { eventControlNotice } from './event-control';

describe('eventControlNotice', () => {
  it('rejects an end date before the start date', () => {
    expect(eventControlNotice('draft', '2026-05-02', '2026-05-01', '2026-01-01')).toBe('datesInvalid');
  });
  it('warns that a live event before its start date is still closed', () => {
    expect(eventControlNotice('live', '2027-01-01', '', '2026-12-16')).toBe('notYetOpen');
  });
  it('warns that a live event after its end date is closed', () => {
    expect(eventControlNotice('live', '2026-01-01', '2026-12-15', '2026-12-16')).toBe('alreadyOver');
  });
  it('accepts live inside the window, without dates, and on the boundary days', () => {
    expect(eventControlNotice('live', '2026-01-01', '2026-12-31', '2026-12-16')).toBeNull();
    expect(eventControlNotice('live', '', '', '2026-12-16')).toBeNull();
    expect(eventControlNotice('live', '2026-12-16', '2026-12-16', '2026-12-16')).toBeNull();
  });
  it('does not warn about dates outside the live phase', () => {
    expect(eventControlNotice('preregistration', '2027-01-01', '', '2026-12-16')).toBeNull();
  });
});
