import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAllEvents } from '@/hooks/useAllEvents';
import type { EventConfig } from '@/config/events/types';

export const FEATURED_KEY = 'featured_event_slug';

/** Questions of all events by text scope; falls back to the event title. */
function useEventQuestions() {
  return useQuery({
    queryKey: ['event-questions'],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_settings').select('key, value').or('key.like.%_question_de,key.like.%_question_en,key.like.%_question');
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.key, r.value.trim()])) as Record<string, string>;
    },
    staleTime: 60_000,
  });
}

export function eventQuestion(event: EventConfig, texts: Record<string, string>, lang: 'de' | 'en'): string {
  const scope = event.textScope ?? event.slug;
  return texts[`${scope}_question_${lang}`] || texts[`${scope}_question_de`] || texts[`${scope}_question`] || event.title;
}

/** The event labelled "current question" in the master dashboard; no fallback to another event. */
export function useFeaturedEvent() {
  const events = useAllEvents();
  const texts = useEventQuestions();
  const slug = useQuery({
    queryKey: ['featured-event-slug'],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_settings').select('value').eq('key', FEATURED_KEY).maybeSingle();
      if (error) throw error;
      return (data?.value ?? '').trim() || null;
    },
  });
  const featured = slug.data ? events.data?.find((e) => e.slug === slug.data) ?? null : null;
  return {
    featured,
    featuredSlug: slug.data ?? null,
    events: events.data ?? [],
    texts: texts.data ?? {},
    isLoading: events.isLoading || slug.isLoading,
  };
}
