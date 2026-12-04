import { supabase } from '@/integrations/supabase/client';

export type EventTable = 'event_signups' | 'event_participants' | 'event_campaign_sends';

/** Reads a unified event_* table, paginating past the 1000-row API limit; optional event filter. */
export async function fetchEventRows<T>(table: EventTable, columns: string, eventSlug?: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase.from(table).select(columns).range(from, from + 999);
    if (eventSlug) q = q.eq('event_slug', eventSlug);
    const { data, error } = await q;
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}
