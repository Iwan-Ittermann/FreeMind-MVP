import type { EventConfig } from '@/config/events/types';

/** Where "Mitmachen" leads: straight into the discussion on a device that already takes part. */
export function joinTarget(event: EventConfig, hasPassphrase: boolean): string {
  if (hasPassphrase) return event.routes.discussion;
  // Dashboard-created events share the neutral join page; hand-built events keep their own landing page.
  if (event.phase) return `/${event.slug}/join`;
  return event.routes.landing === '/' ? event.routes.discussion : event.routes.landing;
}

/** Link to the current question from subpages; the start page when no question is labelled. */
export function currentQuestionTarget(featured: EventConfig | null, hasPassphrase: boolean): string {
  return featured ? joinTarget(featured, hasPassphrase) : '/';
}

/** Finished events for the archive list; the current question is never listed there. */
export function archivedEvents(events: EventConfig[], today: string, featuredSlug: string | null): EventConfig[] {
  return events.filter((e) => {
    if (e.slug === featuredSlug || e.phase === 'draft') return false;
    if (e.phase === 'ended') return true;
    if (e.topicSettingKey === 'archive_topic_short_code') return true;
    return !!e.timeline.endsAt && e.timeline.endsAt < today;
  });
}

/** Remaining time of a vote round as whole days and hours. */
export function remaining(endsAt: string, now = Date.now()): { days: number; hours: number } {
  const ms = Math.max(0, new Date(endsAt).getTime() - now);
  const hours = Math.floor(ms / 3_600_000);
  return { days: Math.floor(hours / 24), hours: hours % 24 };
}

/** Whole-number percentages for the bars; an empty round shows 0 everywhere. */
export function percentages(counts: Record<string, number>): Record<string, number> {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(counts).map(([id, n]) => [id, total ? Math.round((n / total) * 100) : 0]));
}

/** Option with the most votes; null on a tie for first place or without votes. */
export function winnerId(counts: Record<string, number>): string | null {
  const sorted = Object.entries(counts).sort(([, a], [, b]) => b - a);
  if (!sorted.length || sorted[0][1] === 0) return null;
  if (sorted[1] && sorted[1][1] === sorted[0][1]) return null;
  return sorted[0][0];
}
