import type { EventConfig, EventPhase } from './types';
import { EVENTS } from './registry';

export interface EventRow {
  slug: string;
  title: string;
  phase: string;
  starts_at: string | null;
  ends_at: string | null;
  config?: unknown;
}

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
const RESERVED = new Set(['admin', 'go', 'confirm', 'legal', 'about', 'sim', ...EVENTS.map((e) => e.slug)]);

/** Returns an error key or null when the slug can be used for a new event. */
export function validateSlug(slug: string, existing: string[]): string | null {
  if (!SLUG_PATTERN.test(slug)) return 'slugInvalid';
  if (RESERVED.has(slug) || existing.includes(slug)) return 'slugTaken';
  return null;
}

/** Builds a full config for a dashboard-created event with its own text scope and routes. */
export function rowToEvent(row: EventRow): EventConfig {
  const base = EVENTS[0];
  const config = row.config && typeof row.config === 'object' && !Array.isArray(row.config) ? row.config as Record<string, unknown> : {};
  return {
    ...base,
    topicSettingKey: undefined,
    topicShortCode: typeof config.topic_short_code === 'string' ? config.topic_short_code : undefined,
    question: typeof config.question === 'string' ? config.question : undefined,
    slug: row.slug,
    title: row.title,
    textScope: row.slug,
    routes: { landing: `/${row.slug}`, discussion: `/${row.slug}/go`, confirm: `/${row.slug}/confirm`, admin: `/admin/${row.slug}` },
    timeline: { startsAt: row.starts_at ?? undefined, endsAt: row.ends_at ?? undefined },
    presentation: 'default',
    graph: EVENTS[0].graph,
    simulation: undefined,
    mail: { templatePrefix: `campaign-${row.slug}-` },
    features: { polarizationPoll: false, lateSignup: false, atprotoMirror: false, swipeInterface: config.swipe_interface === true, swipeThreshold: typeof config.swipe_threshold === 'number' ? config.swipe_threshold : 1 },
    phase: row.phase as EventPhase,
  } ;
}

/** Slugs of events created in the master dashboard; learned while the app runs. */
const dbSlugs = new Set<string>();

/** Makes dashboard-created event slugs known to path resolution. */
export function registerEventSlugs(slugs: string[]): void {
  for (const slug of slugs) if (SLUG_PATTERN.test(slug)) dbSlugs.add(slug);
}

/** True for registry events and for events created in the master dashboard. */
export function isKnownEventSlug(slug: string): boolean {
  return EVENTS.some((e) => e.slug === slug) || dbSlugs.has(slug);
}

/**
 * Which event a page belongs to: the event whose route the path starts with.
 * Unknown, reserved or unrelated paths are the main event, so pages that were
 * built before the events table (/, /go, /aug-test) keep their old account space.
 */
export function eventSlugForPath(pathname: string): string {
  const segment = (pathname.toLowerCase().split('/').filter(Boolean)[0] ?? '');
  if (!segment || !SLUG_PATTERN.test(segment)) return 'berlin';
  return isKnownEventSlug(segment) ? segment : 'berlin';
}

/** Static registry events first; database events never override a registry slug. */
export function mergeEvents(rows: EventRow[]): EventConfig[] {
  registerEventSlugs(rows.map((r) => r.slug));
  const known = new Set(EVENTS.map((e) => e.slug));
  return [...EVENTS, ...rows.filter((r) => !known.has(r.slug)).map(rowToEvent)];
}
