/**
 * EventConfig — declarative description of one live event.
 * Target architecture (see docs/EVENTS.md). Not yet wired into routing;
 * existing pages migrate onto it phase by phase.
 */
export type EventSlug = string;
export type EventPhase = 'draft' | 'preregistration' | 'live' | 'ended';
export type EventTextScope = 'berlin' | 'wedium' | 'gutefrage' | (string & {});

/** Pluggable layout strategies, registered in src/lib/graph-algorithms (planned). */
export type GraphLayoutAlgorithm = 'disagreement-polar' | 'concentric-discrete' | 'force-cluster';
export type RadiusFormula = 'understanding_x_disagreement' | 'pure_respect';
export type AngleFormula = 'averaged_disagreement' | 'cluster_similarity';

export interface EventGraphConfig {
  layoutAlgorithm: GraphLayoutAlgorithm;
  metrics: { radiusFormula: RadiusFormula; angleFormula: AngleFormula };
  visuals: {
    nodeStyle: 'signal-dots' | 'wedium-avatars' | 'stars';
    background: 'cosmic-eye' | 'cosmos' | 'wedium-rings';
    ringCount: number;
    showNodePoints: boolean;
  };
  tuning?: { collisionDriftCap?: number; radiusMin?: number };
}

export interface EventConfig {
  slug: EventSlug;
  /** Human-readable name shown in admin dashboards. */
  title: string;
  /** Scope of app_settings text tokens ({{eventQuestion}}, {{eventDate}}). */
  textScope: EventTextScope;
  /** app_settings key holding the short code of the event's single topic. */
  topicSettingKey?: string;
  /** Native event topic, stored in events.config; no legacy fallback. */
  topicShortCode?: string;
  question?: string;
  routes: { landing: string; discussion: string; confirm?: string; admin: string };
  /** Shown/edited via app_settings; these are fallbacks only. */
  timeline: { startsAt?: string; endsAt?: string };
  /** UI/presentation variant rendered by the shared discussion renderer. */
  presentation: 'default' | 'wedium';
  graph: EventGraphConfig;
  simulation?: { dataset: 'ai' | 'august'; speed: number };
  mail: { templatePrefix: string; campaignFunction?: string };
  features: { polarizationPoll: boolean; lateSignup: boolean; atprotoMirror: boolean };
  /** Optional partner/registration link shown to visitors without access. */
  links?: { partner?: { href: string; label: string } };
  /** Read-only time-lapse of the recorded discussion once the event has ended (planned). */
  playback?: { enabled: boolean; speed: number };
  /** Set for dashboard-created events; registry events use app_settings phase. */
  phase?: EventPhase;
}

/** What the shared discussion renderer needs to style itself (events and the showcase sim). */
export type DiscussionPresentation = Pick<EventConfig, 'slug' | 'presentation' | 'graph' | 'links'>;
