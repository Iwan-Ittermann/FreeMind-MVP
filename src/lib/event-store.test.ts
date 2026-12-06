import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eventCampaigns, eventParticipants, eventSignups, historicSignupRow } from '../../supabase/functions/_shared/event-store';
import { authenticateCronRequest } from '../../supabase/functions/_shared/cron-auth';

function mockClient() {
  const query = {
    eq: vi.fn(), select: vi.fn(), insert: vi.fn(), update: vi.fn(), delete: vi.fn(), upsert: vi.fn(),
  };
  for (const method of Object.values(query)) method.mockReturnValue(query);
  const client = { from: vi.fn(() => query), rpc: vi.fn() };
  return { client: client as unknown as Parameters<typeof eventSignups>[0], calls: client, query };
}

describe('unified historic event store', () => {
  it.each(['main', 'wedium', 'gutefrage'] as const)('scopes every read/update/delete to %s and its historic source', event => {
    const { client, calls, query } = mockClient();
    const source = { main: 'signups', wedium: 'wedium_signups', gutefrage: 'gutefrage_signups' }[event];
    eventSignups(client, event).select('id:legacy_id');
    eventSignups(client, event).update({ confirmed_at: '2026-12-06T16:58:00Z' });
    eventSignups(client, event).delete();
    expect(calls.from.mock.calls).toEqual([['event_signups'], ['event_signups'], ['event_signups']]);
    expect(query.eq.mock.calls).toEqual(Array.from({ length: 3 }, () => [['event_slug', event], ['legacy_table', source]]).flat());
  });

  it('preserves the old signup id and refuses scope overrides', () => {
    const row = historicSignupRow('wedium', { id: 'old-signup-id', event_slug: 'main', legacy_table: 'signups', email: 'test@example.invalid' });
    expect(row.legacy_id).toBe('old-signup-id');
    expect(row).not.toHaveProperty('id');
    expect(row.event_slug).toBe('wedium');
    expect(row.legacy_table).toBe('wedium_signups');
  });

  it('keeps Gutefrage attribution on the shared signup and out of access fields', () => {
    const row = historicSignupRow('gutefrage', { post_id: 'tracking_test', utm_source: 'gutefrage', is_test: true, analytics_id: 'analytics-test' });
    expect(row.attribution).toEqual({ post_id: 'tracking_test', utm_source: 'gutefrage', analytics_id: 'analytics-test' });
    expect(row.is_test).toBe(true);
    expect(row).not.toHaveProperty('post_id');
  });

  it('preserves August opt-in defaults and an explicit opt-out', () => {
    expect(historicSignupRow('main', {}).prefs).toEqual({ daily_report_opt_in: true, notification_digest_opt_in: true });
    expect(historicSignupRow('main', { notification_digest_opt_in: false }).prefs).toEqual({ daily_report_opt_in: true, notification_digest_opt_in: false });
  });

  it('does not overwrite attribution, preferences or IP when refreshing a token', () => {
    const { client, query } = mockClient();
    eventSignups(client, 'gutefrage').update({ confirm_token: 'test-token' });
    expect(query.update).toHaveBeenCalledWith({ confirm_token: 'test-token' });
  });

  it('keys membership uniqueness by event and user, not user alone', () => {
    const { client, calls, query } = mockClient();
    eventParticipants(client, 'wedium').upsert({ user_id: 'test-user', signup_id: 'old-id' });
    expect(calls.from).toHaveBeenCalledWith('event_participants');
    expect(query.upsert).toHaveBeenCalledWith({ event_slug: 'wedium', user_id: 'test-user', signup_id: 'old-id' }, { onConflict: 'event_slug,user_id' });
  });

  it('records delivery atomically without changing old ids on retries', () => {
    const { client, calls } = mockClient();
    const row = { campaign_key: 'campaign-wedium-start', signup_id: 'old-id', recipient_email: 'test@example.invalid' };
    eventCampaigns(client, 'wedium').upsert(row);
    expect(calls.rpc).toHaveBeenCalledWith('record_event_campaign_delivery', {
      _event_slug: 'wedium', _campaign_key: row.campaign_key, _signup_id: 'old-id', _recipient_email: row.recipient_email,
    });
    expect(calls.from).not.toHaveBeenCalled();
  });

  it('scopes old tracking links to their original event', () => {
    const { client, calls, query } = mockClient();
    eventCampaigns(client, 'main').select('id, opened_at');
    eventCampaigns(client, 'wedium').update({ open_count: 2 });
    expect(calls.from.mock.calls).toEqual([['event_campaign_sends'], ['event_campaign_sends']]);
    expect(query.eq.mock.calls).toEqual([['event_slug', 'main'], ['legacy_table', 'campaign_sends'], ['event_slug', 'wedium'], ['legacy_table', 'wedium_campaign_sends']]);
  });
});

describe('scheduled mail authentication', () => {
  beforeEach(() => vi.stubGlobal('Deno', { env: { get: (key: string) => ({ LOVABLE_CRON_SECRET: 'test-schedule-secret', LOVABLE_CRON_SECRET_PREVIOUS: 'test-previous-secret' } as Record<string, string>)[key] } }));

  it('rejects a forged service_role claim', () => {
    const forged = `unsigned.${btoa(JSON.stringify({ role: 'service_role' }))}.unsigned`;
    expect(authenticateCronRequest(new Request('https://example.invalid', { headers: { authorization: `Bearer ${forged}` } }))?.status).toBe(401);
  });

  it('accepts the managed schedule credential', () => {
    expect(authenticateCronRequest(new Request('https://example.invalid', { headers: { authorization: 'Bearer test-schedule-secret' } }))).toBeNull();
  });
});