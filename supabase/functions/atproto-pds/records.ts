// Freemind lexicon records (see ./lexicons). Pure helpers, unit-tested.
export const OPINION = "chat.freemind.opinion";
export const MESSAGE = "chat.freemind.message";
export const MIN_BATCH_ITEMS = 10;
export const MIN_BATCH_IDENTITIES = 5;

export type OpinionRecord = { $type: typeof OPINION; text: string; eventSlug: string; eventQuestion?: string; createdAt: string };
export type MessageRecord = { $type: typeof MESSAGE; text: string; eventSlug: string; conversationRef: string; replyTo?: string; createdAt: string };
export type FreemindRecord = OpinionRecord | MessageRecord;

const SLUG = /^[a-z0-9-]{1,64}$/;
const AT_URI = /^at:\/\/did:[a-z]+:[A-Za-z0-9._:%-]+\/[a-z0-9.]+\/[A-Za-z0-9._~:-]+$/;

export function validateRecord(r: FreemindRecord): string[] {
  const errors: string[] = [];
  const max = r.$type === OPINION ? 1500 : 1000;
  if (typeof r.text !== "string" || !r.text.trim() || r.text.length > max) errors.push("text");
  if (!SLUG.test(r.eventSlug)) errors.push("eventSlug");
  if (Number.isNaN(Date.parse(r.createdAt))) errors.push("createdAt");
  if (r.$type === OPINION) {
    if (r.eventQuestion !== undefined && r.eventQuestion.length > 300) errors.push("eventQuestion");
  } else if (r.$type === MESSAGE) {
    if (!r.conversationRef || r.conversationRef.length > 64) errors.push("conversationRef");
    if (r.replyTo !== undefined && !AT_URI.test(r.replyTo)) errors.push("replyTo");
  } else errors.push("$type");
  return errors;
}

/** Round a release time down to the hour so the original moment is not exported. */
export function roundToHour(date: Date): string {
  const d = new Date(date);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
}

/** Mixing rule: a batch may be released only with enough items and distinct authors. */
export function batchReleasable(items: { identityId: string }[]): boolean {
  return items.length >= MIN_BATCH_ITEMS && new Set(items.map((i) => i.identityId)).size >= MIN_BATCH_IDENTITIES;
}

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const TEST_TEXTS = [
  "Klimaschutz muss sozial gerecht finanziert werden.",
  "Ohne Kernkraft schaffen wir die Ziele nicht rechtzeitig.",
  "Ein höherer CO2-Preis ist das wirksamste Instrument.",
  "Kommunen brauchen mehr Geld für Wärmenetze.",
  "Verbote schaden der Akzeptanz mehr als sie nutzen.",
];

/** Synthetic dry-run content: one opinion per identity plus one message each. No user data. */
export function syntheticRecords(identityIds: string[], eventSlug: string, createdAt: string) {
  return identityIds.flatMap((identityId, i) => [
    { identityId, kind: "opinion" as const, record: { $type: OPINION, text: `[Test] ${TEST_TEXTS[i % TEST_TEXTS.length]}`, eventSlug, eventQuestion: "[Test] Wie schaffen wir Klimaneutralität?", createdAt } as FreemindRecord },
    { identityId, kind: "message" as const, record: { $type: MESSAGE, text: `[Test] Antwort ${i + 1}: Gutes Argument, aber wer zahlt?`, eventSlug, conversationRef: `test-pair-${Math.floor(i / 2)}`, createdAt } as FreemindRecord },
  ]);
}

/** Synthetic source IDs are UUIDs; readable retry keys belong in the text column. */
export function testOutboxRows(items: ReturnType<typeof syntheticRecords>, eventSlug: string, batchId: string, now: string) {
  return items.map((item, i) => ({
    event_slug: eventSlug, identity_id: item.identityId, batch_id: batchId, record_kind: item.kind,
    source_id: crypto.randomUUID(), idempotency_key: `test:${batchId}:${i}`, payload: item.record,
    release_after: now, release_deadline: now,
  }));
}
