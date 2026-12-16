import type { EventPhase } from '@/config/events/types';

export const EVENT_PHASES: EventPhase[] = ['draft', 'preregistration', 'live', 'ended'];

export type EventControlNotice = 'datesInvalid' | 'notYetOpen' | 'alreadyOver';

/**
 * Why a phase/date combination would not behave as its phase suggests.
 * Mirrors the database write guard: posting needs phase `live` inside the date window.
 * Dates are ISO days (YYYY-MM-DD), so string comparison is date comparison.
 */
export function eventControlNotice(phase: EventPhase, startsAt: string, endsAt: string, today: string): EventControlNotice | null {
  if (startsAt && endsAt && endsAt < startsAt) return 'datesInvalid';
  if (phase !== 'live') return null;
  if (startsAt && today < startsAt) return 'notYetOpen';
  if (endsAt && today > endsAt) return 'alreadyOver';
  return null;
}
