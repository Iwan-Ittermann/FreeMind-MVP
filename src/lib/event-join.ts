import { supabase } from '@/integrations/supabase/client';
import { generatePassphrase, isValidPassphrase } from '@/lib/passphrase';
import { getDevicePassphrase } from '@/lib/device-passphrase';
import { loginWithPassphrase } from '@/lib/passphrase-login';

export type ChannelKind = 'email' | 'telegram' | 'whatsapp';
/** Kinds people can pick today; messengers appear once their connections exist. */
export const LIVE_CHANNEL_KINDS: ChannelKind[] = ['email'];

/** Status from a function reply, also when it answered with a 4xx (body still carries it). */
async function readStatus(data: unknown, error: unknown): Promise<string> {
  const direct = (data as { status?: string } | null)?.status;
  if (direct) return direct;
  const ctx = (error as { context?: Response } | null)?.context;
  try { return ((await ctx?.clone().json()) as { status?: string })?.status ?? 'error'; } catch { return 'error'; }
}

export type JoinStatus = 'ok' | 'invalid' | 'closed' | 'rate_limited' | 'error';

/**
 * Joins a dashboard-created event without any e-mail: the server creates this
 * event's own account for the passphrase, then we sign in (device remembers it).
 * Re-joining with an existing account just signs in.
 */
export async function joinEvent(eventSlug: string, language: string, raw?: string): Promise<{ status: JoinStatus; passphrase: string }> {
  const passphrase = (raw ?? '').trim().toLowerCase() || getDevicePassphrase() || generatePassphrase();
  if (!isValidPassphrase(passphrase)) return { status: 'invalid', passphrase };
  const { data, error } = await supabase.functions.invoke('event-join', {
    body: { eventSlug, passphrase, language },
  });
  const status = await readStatus(data, error);
  if (status !== 'ok' && status !== 'exists') {
    return { status: (['invalid', 'closed', 'rate_limited'].includes(status) ? status : 'error') as JoinStatus, passphrase };
  }
  const login = await loginWithPassphrase(passphrase, eventSlug);
  return { status: login.ok ? 'ok' : 'error', passphrase };
}

async function channelCall(body: Record<string, unknown>): Promise<string> {
  const { data, error } = await supabase.functions.invoke('contact-channel', { body });
  return readStatus(data, error);
}

export const addContactChannel = (eventSlug: string, passphrase: string, kind: ChannelKind, address: string, language: string) =>
  channelCall({ action: 'add', eventSlug, passphrase, kind, address, language });
export const removeContactChannel = (eventSlug: string, passphrase: string, kind: ChannelKind) =>
  channelCall({ action: 'remove', eventSlug, passphrase, kind });
export const confirmContactChannel = async (token: string) => {
  const { data, error } = await supabase.functions.invoke('contact-channel', { body: { action: 'confirm', token } });
  return { status: await readStatus(data, error), eventSlug: data?.eventSlug as string | undefined };
};
export const resendContactMessage = (signupId: string) => channelCall({ action: 'resend', signupId });
// Kept for callers from the first shared-dashboard iteration.
export const resendContactConfirm = resendContactMessage;
