import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useMyOpinionRatings } from './useTTChats';
export function useSwipeData(topicId: string, own: string | null) {
 const {user}=useAuth(); const qc=useQueryClient();
 const ratings=useMyOpinionRatings(topicId,own);
 const requests=useQuery({queryKey:['swipeRequests',topicId,own,user?.id],enabled:!!topicId && !!own && !!user,refetchInterval:5000,queryFn:async()=>{
  const rows=[]; for(let offset=0;;){const {data,error}=await supabase.from('chat_requests').select('id,requester_opinion_id,target_opinion_id,status,swipe_difference,ai_intro,intro_kind,created_at').eq('topic_id',topicId).or(`requester_opinion_id.eq.${own},target_opinion_id.eq.${own}`).order('id').range(offset,offset+499);if(error)throw error;if(!data.length)break;rows.push(...data);offset+=data.length;}return rows;
 }});
 const publicChats=useQuery({queryKey:['swipePublic',topicId],enabled:!!topicId,refetchInterval:5000,queryFn:async()=>{const rows=[];for(let offset=0;;){const {data,error}=await supabase.rpc('swipe_public_chats',{p_topic:topicId}).order('id').range(offset,offset+499);if(error)throw error;if(!data.length)break;rows.push(...data);offset+=data.length;}return rows;}});
 const eligibility=useQuery({queryKey:['swipeEligibility',topicId,user?.id],enabled:!!topicId,queryFn:async()=>{
  const counts=new Map<string,number>();const sums=new Map<string,number>();for(let offset=0;;){const {data,error}=await supabase.rpc('get_topic_disagreement_pairs',{_topic_id:topicId}).order('rater_opinion_id').order('target_opinion_id').range(offset,offset+499);if(error)throw error;if(!data.length)break;for(const r of data){counts.set(r.target_opinion_id,(counts.get(r.target_opinion_id)||0)+1);sums.set(r.target_opinion_id,(sums.get(r.target_opinion_id)||0)+Number(r.disagreement));}offset+=data.length;}
  const excluded=new Set<string>(); const blocked=new Set<string>();
  if(user){for(let offset=0;;){const {data,error}=await supabase.from('reports').select('content_id').eq('reporting_user_id',user.id).eq('content_type','Opinion').order('id').range(offset,offset+499);if(error)throw error;if(!data.length)break;data.forEach(r=>excluded.add(r.content_id));offset+=data.length;}
  const {data,error}=await supabase.from('user_blocks').select('blocked_user_id').eq('blocker_id',user.id);if(error)throw error;data?.forEach(r=>blocked.add(r.blocked_user_id));}
  const leaning=new Map([...sums].map(([id,sum])=>[id,Math.round(sum/counts.get(id)!)]));
  return {counts,leaning,excluded,blocked};
 }});
 useEffect(()=>{
  if(!topicId)return;
  let timer:ReturnType<typeof setTimeout>;
  const refresh=()=>{clearTimeout(timer);timer=setTimeout(()=>{void qc.invalidateQueries({queryKey:['swipeRequests',topicId]});void qc.invalidateQueries({queryKey:['swipePublic',topicId]});},150);};
  const channel=supabase.channel(`swipe-${topicId}-${Math.random()}`)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_requests',filter:`topic_id=eq.${topicId}`},refresh)
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'chat_requests',filter:`topic_id=eq.${topicId}`},refresh)
    .subscribe();
  return()=>{clearTimeout(timer);void supabase.removeChannel(channel);};
 },[topicId,qc]);
 return {ratings:ratings.data??new Map<string,number>(),requests:requests.data??[],publicChats:publicChats.data??[],eligibility:eligibility.data,loading:ratings.isLoading||eligibility.isLoading,error:ratings.error||requests.error||publicChats.error||eligibility.error};
}
export type SwipeRequest = ReturnType<typeof useSwipeData>['requests'][number];
