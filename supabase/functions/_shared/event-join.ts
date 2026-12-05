// Pure rules for the shared event join, kept separate so they are unit-testable.
export const JOINABLE_PHASES = ["preregistration", "live"] as const;
export const MAX_JOINS_PER_IP_PER_HOUR = 20;
export const CHANNEL_CONFIRM_HOURS = 48;
export const LIVE_CHANNEL_KINDS = ["email"] as const; // telegram/whatsapp wait for their connections

export function isJoinablePhase(phase: string | null | undefined): boolean {
  return !!phase && (JOINABLE_PHASES as readonly string[]).includes(phase);
}
export function isValidSlug(slug: unknown): slug is string {
  return typeof slug === "string" && /^[a-z0-9][a-z0-9-]{1,39}$/.test(slug);
}
export function isValidEmail(v: unknown): v is string {
  return typeof v === "string" && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}
export function isExpired(expiresAt: string | null | undefined, now = new Date()): boolean {
  return !expiresAt || new Date(expiresAt) < now;
}
/** Messages never carry opinion texts: only the event name and a link. */
export function notificationText(eventTitle: string, kind: "reply" | "access"): string {
  return kind === "reply" ? `Neue Antwort in ${eventTitle}` : `Dein Zugang zu ${eventTitle}`;
}
