// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';

const signInWithPassword = vi.fn();
const signUp = vi.fn();
const signOut = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => signInWithPassword(...args),
      signUp: (...args: unknown[]) => signUp(...args),
      signOut: (...args: unknown[]) => signOut(...args),
    },
  },
}));

import { loginToEvent, logoutEverywhere } from './passphrase-login';
import { rememberDevicePassphrase, getDevicePassphrase } from './device-passphrase';

function lastEmail(): string {
  const call = signInWithPassword.mock.calls.at(-1)?.[0] as { email: string };
  return call.email;
}

describe('signing into an event with the passphrase on the device', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    signInWithPassword.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: null });
  });

  it('refuses to switch events before the device knows a passphrase', async () => {
    const res = await loginToEvent('wedium');
    expect(res).toEqual({ ok: false, reason: 'no-device-passphrase' });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it('uses that event\'s own account space, so the same words open different accounts', async () => {
    rememberDevicePassphrase('brave-ocean-dance-42');

    await loginToEvent('wedium');
    expect(lastEmail()).toBe('brave.ocean.dance.42@wedium.local');

    await loginToEvent('berlin');
    expect(lastEmail()).toBe('brave.ocean.dance.42@freemind.local');

    await loginToEvent('neues-event');
    expect(lastEmail()).toBe('brave.ocean.dance.42@neues-event.local');
  });

  it('logs out of every event on the device and forgets the passphrase', async () => {
    rememberDevicePassphrase('brave-ocean-dance-42');

    await logoutEverywhere();

    expect(getDevicePassphrase()).toBeNull();
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});
