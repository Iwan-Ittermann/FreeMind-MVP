import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { useTutorialScope } from './useTutorialScope';
import { resolveTutorialRows } from '@/lib/tutorial-scope';

export type TutorialHighlight = 'none' | 'difference' | 'chat';
export interface TutorialStep { id: string; text: string; highlight: TutorialHighlight; }
export interface TutorialStepRow {
  id?: string; event_slug: string; text: string; text_en: string | null;
  highlight: TutorialHighlight; sort_order: number; is_active: boolean;
}
const DEFAULT_STEPS: TutorialStepRow[] = [
  { event_slug: '', sort_order: 10, text: 'Klick auf andere Meinungen und bewerte sie.', text_en: 'Click on other opinions and rate your agreement or disagreement.', highlight: 'difference', is_active: true },
  { event_slug: '', sort_order: 20, text: 'Jetzt kannst du mit ihnen chatten.', text_en: 'Now you can start a chat with them.', highlight: 'chat', is_active: true },
];

/** Shared defaults plus this event's overrides; disabled overrides never revive defaults. */
export function useTutorialSteps(scope?: string) {
  const routeScope = useTutorialScope();
  const slug = scope ?? routeScope;
  const { i18n } = useTranslation();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['tutorialSteps', slug],
    queryFn: async () => {
      const { data, error } = await supabase.from('tutorial_steps')
        .select('id,event_slug,text,text_en,highlight,sort_order,is_active')
        .in('event_slug', slug ? ['', slug] : ['']).order('sort_order');
      if (error) throw error;
      return data as TutorialStepRow[];
    },
    staleTime: 0,
  });
  const rows = resolveTutorialRows(query.data?.length ? query.data : DEFAULT_STEPS, slug, row => String(row.sort_order))
    .sort((a,b) => a.sort_order - b.sort_order);
  const steps: TutorialStep[] = rows.filter(row => row.is_active).map(row => ({
    id: row.id ?? `default-${row.sort_order}`,
    text: i18n.language.startsWith('de') ? row.text : (row.text_en || row.text),
    highlight: row.highlight,
  }));
  const save = useMutation({
    mutationFn: async (draft: TutorialStepRow[]) => {
      const { error } = await supabase.from('tutorial_steps').upsert(draft.map(row => ({
        event_slug: slug, sort_order: row.sort_order, text: row.text,
        text_en: row.text_en, highlight: row.highlight, is_active: row.is_active,
      })), { onConflict: 'event_slug,sort_order' });
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['tutorialSteps'] }),
  });
  const reset = useMutation({
    mutationFn: async (order: number) => {
      if (!slug) throw new Error('Cannot reset shared defaults');
      const { error } = await supabase.from('tutorial_steps').delete().eq('event_slug', slug).eq('sort_order', order);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['tutorialSteps'] }),
  });
  return { reset, steps, totalSteps: steps.length, rows, save, isLoading: query.isLoading, error: query.error };
}
