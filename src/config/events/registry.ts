import type { EventConfig, EventGraphConfig } from './types';

export const WEDIUM_PARTNER_LINK = { href: '/wedium', label: 'freemind.chat/wedium' };

export const defaultGraph: EventGraphConfig = {
  layoutAlgorithm: 'disagreement-polar',
  metrics: { radiusFormula: 'understanding_x_disagreement', angleFormula: 'averaged_disagreement' },
  visuals: { nodeStyle: 'signal-dots', background: 'cosmic-eye', ringCount: 10, showNodePoints: true },
};

/** Single source of truth for all live events (documents current state). */
export const EVENTS: EventConfig[] = [
  {
    slug: 'berlin',
    title: 'August-Test (Hauptseite /)',
    textScope: 'berlin',
    topicSettingKey: 'archive_topic_short_code',
    routes: { landing: '/', discussion: '/berlin/go', confirm: '/confirm', admin: '/admin/berlin' },
    timeline: {},
    presentation: 'default',
    graph: defaultGraph,
    simulation: { dataset: 'ai', speed: 180 },
    mail: { templatePrefix: 'campaign-' },
    features: { polarizationPoll: true, lateSignup: false, atprotoMirror: false },
  },
  {
    slug: 'wedium',
    title: 'Wedium',
    textScope: 'wedium',
    topicSettingKey: 'real_topic_short_code',
    routes: { landing: '/wedium', discussion: '/wedium/go', confirm: '/wedium/confirm', admin: '/admin/wedium' },
    timeline: { startsAt: '2026-11-12', endsAt: '2026-11-15' },
    presentation: 'wedium',
    graph: {
      ...defaultGraph,
      visuals: { nodeStyle: 'wedium-avatars', background: 'wedium-rings', ringCount: 20, showNodePoints: true },
    },
    links: { partner: WEDIUM_PARTNER_LINK },
    simulation: { dataset: 'ai', speed: 180 },
    mail: { templatePrefix: 'campaign-wedium-', campaignFunction: 'wedium-campaign-emails' },
    features: { polarizationPoll: true, lateSignup: true, atprotoMirror: false },
  },
  {
    slug: 'gutefrage',
    title: 'Gutefrage',
    textScope: 'gutefrage',
    routes: { landing: '/gutefrage', discussion: '/gutefrage/go', confirm: '/gutefrage/confirm', admin: '/admin/gutefrage' },
    timeline: {},
    presentation: 'default',
    graph: defaultGraph,
    mail: { templatePrefix: 'gutefrage-' },
    features: { polarizationPoll: false, lateSignup: false, atprotoMirror: false },
  },
];

export function getEvent(slug: string): EventConfig | undefined {
  return EVENTS.find(e => e.slug === slug);
}
