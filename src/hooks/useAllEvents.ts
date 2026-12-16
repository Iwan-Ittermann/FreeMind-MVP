import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { mergeEvents, type EventRow } from '@/config/events/db-events';

/** Registry events plus events created in the master dashboard. */
export function useAllEvents() {
  return useQuery({
    queryKey: ['all-events'],
    queryFn: async () => {
      const { data, error } = await supabase.from('events').select('slug, title, phase, starts_at, ends_at, config').order('created_at');
      if (error) throw error;
      return mergeEvents((data ?? []) as EventRow[]);
    },
  });
}
