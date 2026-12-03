export interface EventStats {
  signups: number;
  confirmed: number;
  participants: number;
  mailsSent: number;
  mailsOpened: number;
}

interface SignupRow { event_slug: string; confirmed_at: string | null; is_test: boolean }
interface ParticipantRow { event_slug: string }
interface SendRow { event_slug: string; opened_at: string | null }

export const emptyStats = (): EventStats => ({ signups: 0, confirmed: 0, participants: 0, mailsSent: 0, mailsOpened: 0 });

/** Aggregates unified event_* rows per event slug; test signups are excluded. */
export function aggregateEventStats(
  signups: SignupRow[],
  participants: ParticipantRow[],
  sends: SendRow[],
): Record<string, EventStats> {
  const out: Record<string, EventStats> = {};
  const get = (slug: string) => (out[slug] ??= emptyStats());
  for (const s of signups) {
    if (s.is_test) continue;
    const st = get(s.event_slug);
    st.signups += 1;
    if (s.confirmed_at) st.confirmed += 1;
  }
  for (const p of participants) get(p.event_slug).participants += 1;
  for (const m of sends) {
    const st = get(m.event_slug);
    st.mailsSent += 1;
    if (m.opened_at) st.mailsOpened += 1;
  }
  return out;
}
