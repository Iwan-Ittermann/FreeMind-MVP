// Berlin (and later events) exporter: pure planning helpers, unit-tested.
// Real user/chat IDs never leave the backend: identities and conversations are keyed by HMAC.
import { MESSAGE, OPINION, roundToHour, type FreemindRecord } from "./records.ts";

export const MIN_DELAY_HOURS = 6;
export const MAX_DELAY_HOURS = 48;
export const MAX_RELEASE_PER_CALL = 60;
/** A claim older than this belongs to a run that died and may be taken again. */
export const STALE_CLAIM_MS = 15 * 60_000;

export type SourceOpinion = { id: string; user_id: string; text: string; created_at: string };
export type SourceMessage = { id: string; sender_id: string; chat_id: string; content: string; created_at: string };
export type PlannedItem = { sourceId: string; authorRef: string; kind: "opinion" | "message"; record: FreemindRecord; releaseAfter: string; releaseDeadline: string };

/** Random release time between MIN and MAX delay; `rand` returns [0,1). */
export function releaseWindow(now: Date, rand: () => number) {
  const span = (MAX_DELAY_HOURS - MIN_DELAY_HOURS) * 3600_000;
  const after = new Date(now.getTime() + MIN_DELAY_HOURS * 3600_000 + Math.floor(rand() * span));
  return { releaseAfter: after.toISOString(), releaseDeadline: new Date(now.getTime() + MAX_DELAY_HOURS * 3600_000).toISOString() };
}

export function planExport(input: {
  eventSlug: string; eventQuestion: string; opinions: SourceOpinion[]; messages: SourceMessage[];
  authorRef: (userId: string) => string; conversationRef: (chatId: string) => string; now: Date; rand: () => number;
}): PlannedItem[] {
  const { eventSlug, now, rand } = input;
  const items: PlannedItem[] = [];
  for (const o of input.opinions) {
    if (!o.text?.trim()) continue;
    items.push({ sourceId: o.id, authorRef: input.authorRef(o.user_id), kind: "opinion", ...releaseWindow(now, rand),
      record: { $type: OPINION, text: o.text.slice(0, 1500), eventSlug, eventQuestion: input.eventQuestion.slice(0, 300), createdAt: roundToHour(new Date(o.created_at)) } });
  }
  for (const m of input.messages) {
    if (!m.content?.trim()) continue;
    items.push({ sourceId: m.id, authorRef: input.authorRef(m.sender_id), kind: "message", ...releaseWindow(now, rand),
      record: { $type: MESSAGE, text: m.content.slice(0, 1000), eventSlug, conversationRef: input.conversationRef(m.chat_id), createdAt: roundToHour(new Date(m.created_at)) } });
  }
  return items;
}

/** Due rows may go out when the mixing rule holds, or when any row passed its deadline. */
export function releaseDecision(due: { identityId: string; releaseDeadline: string }[], now: Date, releasable: (i: { identityId: string }[]) => boolean) {
  if (!due.length) return "wait" as const;
  if (releasable(due)) return "release" as const;
  return due.some((d) => Date.parse(d.releaseDeadline) <= now.getTime()) ? "release" as const : "wait" as const;
}

export const idempotencyKey = (eventSlug: string, kind: string, sourceId: string) => `${eventSlug}:${kind}:${sourceId}`;

/** Claimed rows whose Freemind source is no longer visible are cancelled instead of published. */
export function splitPublishable<T extends { source_id: string }>(rows: T[], visibleSourceIds: Set<string>) {
  return { publish: rows.filter((r) => visibleSourceIds.has(r.source_id)), cancel: rows.filter((r) => !visibleSourceIds.has(r.source_id)) };
}
