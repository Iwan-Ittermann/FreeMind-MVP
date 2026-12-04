import { supabase } from '@/integrations/supabase/client';
import {
  currentEventSlug,
  generatePassphrase,
  isValidPassphrase,
  passphraseToEmail,
  passphraseToPassword,
  type PassphraseScope,
} from '@/lib/passphrase';
import {
  forgetDevicePassphrase,
  getDevicePassphrase,
  rememberDevicePassphrase,
} from '@/lib/device-passphrase';

export interface PassphraseLoginResult {
  ok: boolean;
  reason?: 'invalid-format' | 'not-found' | 'error' | 'no-device-passphrase';
}

export interface PassphraseSignupResult extends PassphraseLoginResult {
  /** The passphrase the account was created with — the person must keep it. */
  passphrase: string;
}

function normalize(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Signs the user in with their passphrase into one event's account.
 * Any silent/anonymous session is signed out first so the passphrase
 * account becomes the active identity. On success the device remembers the
 * passphrase, so the next event needs no re-entry.
 *
 * The event defaults to the page the visitor is on, so passphrases from other
 * events never work here and vice versa.
 */
export async function loginWithPassphrase(
  raw: string,
  eventSlug: PassphraseScope = currentEventSlug(),
): Promise<PassphraseLoginResult> {
  const phrase = normalize(raw);
  if (!isValidPassphrase(phrase)) return { ok: false, reason: 'invalid-format' };
  try {
    await supabase.auth.signOut({ scope: 'local' });
    const { error } = await supabase.auth.signInWithPassword({
      email: passphraseToEmail(phrase, eventSlug),
      password: passphraseToPassword(phrase),
    });
    if (error) return { ok: false, reason: 'not-found' };
    rememberDevicePassphrase(phrase);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/**
 * Signs into an event with the passphrase this device already knows.
 * Used when a person switches events: no re-typing, but still that event's
 * own isolated identity.
 */
export async function loginToEvent(
  eventSlug: PassphraseScope,
): Promise<PassphraseLoginResult> {
  const phrase = getDevicePassphrase();
  if (!phrase) return { ok: false, reason: 'no-device-passphrase' };
  return loginWithPassphrase(phrase, eventSlug);
}

/**
 * Creates the account for one event. The passphrase is the one the person
 * already has on this device when there is one, otherwise a fresh one.
 * With e-mail confirmation on (the default) the person is not signed in until
 * the mail is confirmed; the device already remembers the passphrase.
 */
export async function signupToEvent(
  eventSlug: PassphraseScope,
  raw?: string,
): Promise<PassphraseSignupResult> {
  const phrase = normalize(raw ?? '') || getDevicePassphrase() || generatePassphrase();
  if (!isValidPassphrase(phrase)) return { ok: false, reason: 'invalid-format', passphrase: phrase };
  try {
    await supabase.auth.signOut({ scope: 'local' });
    const { error } = await supabase.auth.signUp({
      email: passphraseToEmail(phrase, eventSlug),
      password: passphraseToPassword(phrase),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      return {
        ok: false,
        reason: error.message.includes('already registered') ? 'not-found' : 'error',
        passphrase: phrase,
      };
    }
    rememberDevicePassphrase(phrase);
    return { ok: true, passphrase: phrase };
  } catch {
    return { ok: false, reason: 'error', passphrase: phrase };
  }
}

/**
 * Logs out of every event on this device and forgets the passphrase.
 * This is the standard logout (LOGIN_CONCEPT.md, Q3).
 */
export async function logoutEverywhere(): Promise<void> {
  forgetDevicePassphrase();
  await supabase.auth.signOut({ scope: 'local' });
}
