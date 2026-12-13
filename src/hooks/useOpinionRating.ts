import { useState, useEffect, useRef, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { getAnimationChannel } from '@/lib/animation-channel';
import { getDemoState, isDemoSession, setDemoDifference, useDemoVersion } from '@/lib/demo-session';

/**
 * Hook for standalone disagreement ratings on opinions.
 * Auto-saves with a 1000ms debounce.
 */
export function useDisagreementRating(
  topicId: string | null,
  myOpinionId: string | null,
  targetOpinionId: string | null,
) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [localDisagreement, setLocalDisagreement] = useState<number | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const demo = isDemoSession();
  const demoVersion = useDemoVersion();
  const queryKey = ['opinionRating', myOpinionId, targetOpinionId];

  // Fetch existing rating
  const { data: dbRating, isLoading: dbLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!myOpinionId || !targetOpinionId) return null;
      const { data, error } = await supabase
        .from('opinion_ratings')
        .select('id, disagreement')
        .eq('rater_opinion_id', myOpinionId)
        .eq('target_opinion_id', targetOpinionId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!myOpinionId && !!targetOpinionId && !demo,
  });
  // Simulations keep the rating in memory only.
  const demoValue = demo && targetOpinionId && demoVersion >= 0 ? getDemoState().differences.get(targetOpinionId)?.value : undefined;
  const existingRating = demo ? (demoValue != null ? { id: 'demo', disagreement: demoValue } : null) : dbRating;
  const isLoading = demo ? false : dbLoading;

  // Reset local state when target changes
  useEffect(() => {
    setLocalDisagreement(null);
  }, [targetOpinionId]);

  // Initialize local state from DB
  useEffect(() => {
    if (existingRating && localDisagreement === null) {
      setLocalDisagreement(existingRating.disagreement);
    }
  }, [existingRating, localDisagreement]);

  // The saved value from DB
  const savedDisagreement = existingRating?.disagreement ?? 5;

  // Upsert mutation
  const mutation = useMutation({
    mutationFn: async (disagreement: number) => {
      if (!myOpinionId || !targetOpinionId || !topicId) throw new Error('Missing IDs');
      if (demo) { setDemoDifference(targetOpinionId, disagreement); return; }

      if (existingRating?.id) {
        const { error } = await supabase
          .from('opinion_ratings')
          .update({ disagreement, updated_at: new Date().toISOString() })
          .eq('id', existingRating.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('opinion_ratings')
          .insert({
            topic_id: topicId,
            rater_opinion_id: myOpinionId,
            target_opinion_id: targetOpinionId,
            disagreement,
          });
        if (error) throw error;
      }

      // Append-only history so points can be weighted by how long a value was held.
      if (user?.id) {
        const { error: evError } = await supabase.from('rating_events').insert({
          topic_id: topicId,
          rater_id: user.id,
          kind: 'difference',
          target_opinion_id: targetOpinionId,
          value: disagreement,
        });
        if (evError) console.error('Failed to log rating event:', evError);
      }
    },
    onSuccess: (_, disagreement) => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['myOpinionRatings'] });
      if (topicId) {
        queryClient.invalidateQueries({ queryKey: ['topic', topicId] });
        const detail = { topicId, events: [{ id: `difference:${myOpinionId}:${targetOpinionId}:${Date.now()}`, type: 'difference_rating', sourceOpinionId: myOpinionId, targetOpinionId, disagreement }] };
        // Broadcast so every viewer sees the badge (self:true echoes it back to us).
        const channel = demo ? null : getAnimationChannel(topicId);
        if (channel) void channel.send({ type: 'broadcast', event: 'graph-event', payload: detail });
        else window.dispatchEvent(new CustomEvent('tt:sim-events', { detail }));
      }
    },
  });

  // Auto-save with debounce
  const setDisagreement = useCallback((value: number) => {
    setLocalDisagreement(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      mutation.mutate(value);
    }, 1000);
  }, [mutation]);

  /** Set the local value without scheduling a save. */
  const setDisagreementLocal = useCallback((value: number) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLocalDisagreement(value);
  }, []);

  /** Save immediately (used by explicit confirm buttons). */
  const saveNow = useCallback(async (value?: number) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const next = value ?? localDisagreement ?? savedDisagreement;
    setLocalDisagreement(next);
    await mutation.mutateAsync(next);
  }, [mutation, localDisagreement, savedDisagreement]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const currentValue = localDisagreement ?? savedDisagreement;

  return {
    disagreement: currentValue,
    setDisagreement,
    setDisagreementLocal,
    saveNow,
    savedDisagreement,
    hasSavedRating: !!existingRating,
    isLoading,
    isSaving: mutation.isPending,
    canRate: !!user && !!myOpinionId && !!targetOpinionId && myOpinionId !== targetOpinionId,
  };
}


/** @deprecated Use useDisagreementRating instead */
export const useOpinionRating = useDisagreementRating;
