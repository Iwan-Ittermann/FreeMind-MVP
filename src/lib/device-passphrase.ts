/**
 * The passphrase this device remembers.
 *
 * Product decision (docs/LOGIN_CONCEPT.md): one passphrase per person for all
 * events, the device keeps it so switching events needs no re-entry, and
 * "log out" forgets it for every event at once.
 *
 * Only the passphrase itself is stored, never an event's user id, so the
 * per-event identities stay unlinkable from the device alone.
 */

const DEVICE_PASSPHRASE_KEY = 'freemind_device_passphrase';

function normalize(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Remembers a passphrase on this device for every event. */
export function rememberDevicePassphrase(passphrase: string): void {
  const phrase = normalize(passphrase);
  if (!phrase) return;
  try {
    localStorage.setItem(DEVICE_PASSPHRASE_KEY, phrase);
  } catch {
    /* storage unavailable (private mode) — the login still works, it is just not remembered */
  }
}

/** The passphrase this device knows, or null. */
export function getDevicePassphrase(): string | null {
  try {
    return localStorage.getItem(DEVICE_PASSPHRASE_KEY);
  } catch {
    return null;
  }
}

/** True when this device already knows a passphrase. */
export function hasDevicePassphrase(): boolean {
  return !!getDevicePassphrase();
}

/** Forgets the passphrase: this is what "log out everywhere on this device" does. */
export function forgetDevicePassphrase(): void {
  try {
    localStorage.removeItem(DEVICE_PASSPHRASE_KEY);
  } catch {
    /* ignore */
  }
}
