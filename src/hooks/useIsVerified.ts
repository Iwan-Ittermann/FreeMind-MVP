import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { isDemoSession } from '@/lib/demo-session';

/**
 * Returns true iff the current auth user is in public.event_participants
 * or has the admin role. Unauthenticated users are never verified.
 */
export function useIsVerified(eventSlug?: string) {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.id ?? null;

  const query = useQuery({
    queryKey: ['is-verified', uid, eventSlug],
    enabled: !!uid && !isDemoSession(),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<boolean> => {
      if (!uid) return false;
      if (eventSlug) {
        const { data, error } = await supabase.rpc('is_event_participant', { p_slug: eventSlug });
        if (error) throw error;
        return !!data;
      }
      const { data: participant } = await supabase
        .from('event_participants')
        .select('user_id')
        .eq('user_id', uid)
        .limit(1)
        .maybeSingle();
      if (participant) return true;

      const { data: role } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', uid)
        .eq('role', 'admin')
        .maybeSingle();
      return !!role;
    },
  });

  // Once auth is resolved and user is unauthenticated, we're definitively not
  // verified — never flip back into a loading state (prevents pill flicker).
  const isLoading = authLoading
    ? true
    : !!uid && query.isPending && query.data === undefined;

  return {
    isVerified: !!query.data,
    isLoading,
    isAuthenticated: !!uid,
  };
}
