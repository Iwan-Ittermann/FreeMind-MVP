import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import {
  loginToEvent,
  loginWithPassphrase,
  logoutEverywhere,
  signupToEvent,
  type PassphraseLoginResult,
  type PassphraseSignupResult,
} from '@/lib/passphrase-login';
import { getDevicePassphrase, hasDevicePassphrase } from '@/lib/device-passphrase';

/**
 * The one login hook every event page uses.
 *
 * Same passphrase, isolated identity per event (docs/LOGIN_CONCEPT.md):
 * - `login(phrase)`        signs into this event's account and lets the device remember the phrase
 * - `loginFromDevice()`    signs in with the phrase the device already knows
 * - `signup(phrase?)`      creates this event's account with the device phrase or a fresh one
 * - `logoutEverywhere()`   logs out of all events on this device and forgets the phrase
 */
export function useEventAuth(eventSlug: string) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [devicePassphrase, setDevicePassphrase] = useState<string | null>(() => getDevicePassphrase());

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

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
      const result = await signupToEvent(eventSlug, phrase);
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
