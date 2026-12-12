import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface VoteOption { id: string; text_de: string; text_en: string; position: number }
export interface VoteState {
  round: { id: string; endsAt: string; closed: boolean } | null;
  options?: VoteOption[];
  votedOptionId?: string | null;
  /** Null until the visitor voted or the round is over. */
  counts?: Record<string, number> | null;
}

/** Reads a function reply even when it answered with a 4xx. */
async function call(body: Record<string, unknown>): Promise<VoteState & { status: string }> {
  const { data, error } = await supabase.functions.invoke('question-vote', { body });
  if (data) return data;
  const ctx = (error as { context?: Response } | null)?.context;
  const parsed = ctx ? await ctx.clone().json().catch(() => null) : null;
  if (parsed) return parsed;
  throw error ?? new Error('question-vote failed');
}

/** Weekly vote on the next question: one click per connection, bars after the own vote. */
export function useQuestionVote() {
  const qc = useQueryClient();
  const state = useQuery({ queryKey: ['question-vote'], queryFn: () => call({ action: 'state' }), staleTime: 30_000 });
  const vote = useMutation({
    mutationFn: (optionId: string) => call({ action: 'vote', optionId }),
    onSuccess: (data) => { if (data.round !== undefined) qc.setQueryData(['question-vote'], data); },
  });
  return { state, vote };
}
