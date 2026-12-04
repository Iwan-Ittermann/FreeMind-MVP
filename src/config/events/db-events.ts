import type { EventConfig, EventPhase } from './types';
import { EVENTS } from './registry';

export interface EventRow {
  slug: string;
  title: string;
  phase: string;
  starts_at: string | null;
  ends_at: string | null;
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
  const base = EVENTS.find((e) => e.slug === 'wedium')!;
  return {
    ...base,
    slug: row.slug,
    title: row.title,
    textScope: row.slug,
    routes: { landing: `/${row.slug}`, discussion: `/${row.slug}/go`, confirm: `/${row.slug}/confirm`, admin: `/admin/${row.slug}` },
    timeline: { startsAt: row.starts_at ?? undefined, endsAt: row.ends_at ?? undefined },
    presentation: 'default',
    graph: EVENTS[0].graph,
    simulation: undefined,
    mail: { templatePrefix: `campaign-${row.slug}-` },
    features: { polarizationPoll: false, lateSignup: false, atprotoMirror: false },
    phase: row.phase as EventPhase,
  } ;
}

/** Static registry events first; database events never override a registry slug. */
export function mergeEvents(rows: EventRow[]): EventConfig[] {
  const known = new Set(EVENTS.map((e) => e.slug));
  return [...EVENTS, ...rows.filter((r) => !known.has(r.slug)).map(rowToEvent)];
}
