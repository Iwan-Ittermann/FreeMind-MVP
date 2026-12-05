// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
const signIn = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
    auth: { signOut: vi.fn(async () => ({})), signInWithPassword: (...a: unknown[]) => signIn(...a) },
  },
}));

import { joinEvent, LIVE_CHANNEL_KINDS } from './event-join';

describe('joinEvent', () => {
  beforeEach(() => { invoke.mockReset(); signIn.mockReset(); localStorage.clear(); });

  it('joins without any e-mail and signs into the event-scoped account', async () => {
    invoke.mockResolvedValue({ data: { status: 'ok' } });
    signIn.mockResolvedValue({ error: null });
    const res = await joinEvent('neues-event', 'de', 'brave-apple-dance-7');
    expect(res.status).toBe('ok');
    expect(invoke.mock.calls[0][1].body).toEqual({ eventSlug: 'neues-event', passphrase: 'brave-apple-dance-7', language: 'de' });
    expect(signIn.mock.calls[0][0].email).toBe('brave.apple.dance.7@neues-event.local');
  });

  it('an existing account (duplicate join) just signs in', async () => {
    invoke.mockResolvedValue({ data: { status: 'exists' } });
    signIn.mockResolvedValue({ error: null });
    expect((await joinEvent('neues-event', 'de', 'brave-apple-dance-7')).status).toBe('ok');
  });

  it('draft or unknown events are refused and nobody is signed in', async () => {
    invoke.mockResolvedValue({ data: { status: 'closed' } });
    expect((await joinEvent('entwurf', 'de', 'brave-apple-dance-7')).status).toBe('closed');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('only e-mail is offered until messenger connections exist', () => {
    expect(LIVE_CHANNEL_KINDS).toEqual(['email']);
  });
});
