import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import {
  loginToEvent,
  loginWithPassphrase,
  logoutEverywhere,
  type PassphraseLoginResult,
  type PassphraseSignupResult as BaseSignupResult,
} from '@/lib/passphrase-login';

type PassphraseSignupResult = BaseSignupResult & { joinStatus: JoinStatus };
import i18n from 'i18next';
import { scopeForEvent } from '@/lib/passphrase';
import { joinEvent, type JoinStatus } from '@/lib/event-join';
import { getDevicePassphrase, hasDevicePassphrase } from '@/lib/device-passphrase';

/**
 * The one login hook every event page uses.
 *
 * Same passphrase, isolated identity per event (docs/LOGIN_CONCEPT.md):
 * - `login(phrase)`        signs into this event's account and lets the device remember the phrase
 * - `loginFromDevice()`    signs in with the phrase the device already knows
 * - `signup(phrase?)`      joins the event without e-mail (server creates the event account) and signs in
 * - `logoutEverywhere()`   logs out of all events on this device and forgets the phrase
 */
/** A session only counts as signed in for the event whose account space it belongs to. */
export function belongsToEvent(user: User | null, eventSlug: string): User | null {
  if (!user?.email) return null;
  return user.email.endsWith(`@${scopeForEvent(eventSlug)}.local`) ? user : null;
}

export function useEventAuth(eventSlug: string) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [devicePassphrase, setDevicePassphrase] = useState<string | null>(() => getDevicePassphrase());

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(belongsToEvent(session?.user ?? null, eventSlug));
      setLoading(false);
    });
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(belongsToEvent(session?.user ?? null, eventSlug));
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, [eventSlug]);

  const refresh = useCallback(() => {
    setDevicePassphrase(getDevicePassphrase());
    void queryClient.invalidateQueries();
  }, [queryClient]);

  const login = useCallback(
    async (phrase: string): Promise<PassphraseLoginResult> => {
      setBusy(true);
      const result = await loginWithPassphrase(phrase, eventSlug);
      setBusy(false);
      if (result.ok) refresh();
      return result;
    },
    [eventSlug, refresh],
  );

  const loginFromDevice = useCallback(async (): Promise<PassphraseLoginResult> => {
    setBusy(true);
    const result = await loginToEvent(eventSlug);
    setBusy(false);
    if (result.ok) refresh();
    return result;
  }, [eventSlug, refresh]);

  const signup = useCallback(
    async (phrase?: string): Promise<PassphraseSignupResult> => {
      setBusy(true);
      const join = await joinEvent(eventSlug, i18n.language?.startsWith('en') ? 'en' : 'de', phrase);
      const result: PassphraseSignupResult = {
        ok: join.status === 'ok',
        reason: join.status === 'ok' ? undefined : join.status === 'invalid' ? 'invalid-format' : 'error',
        passphrase: join.passphrase,
        joinStatus: join.status,
      };
      setBusy(false);
      setDevicePassphrase(getDevicePassphrase());
      void queryClient.invalidateQueries();
      return result;
    },
    [eventSlug, queryClient],
  );

  const logout = useCallback(async () => {
    setBusy(true);
    await logoutEverywhere();
    setBusy(false);
    setDevicePassphrase(null);
    setUser(null);
    void queryClient.invalidateQueries();
  }, [queryClient]);

  return {
    user,
    loading,
    busy,
    devicePassphrase,
    hasDevicePassphrase: hasDevicePassphrase(),
    login,
    loginFromDevice,
    signup,
    logoutEverywhere: logout,
  };
}
