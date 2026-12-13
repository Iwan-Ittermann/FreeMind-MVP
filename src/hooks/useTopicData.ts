import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Opinion, ChatRating } from '@/types/graph';
import { setAnimationChannel, removeAnimationChannel } from '@/lib/animation-channel';
import { useAppSetting } from '@/hooks/useAppSettings';
import { DEMO_USER_ID, demoGraphOverlay, demoOpinion, getDemoState, isDemoSession, useDemoVersion } from '@/lib/demo-session';
import { GRAPH_ANIMATION, graphActivityFields, readingDuration, scheduleOpinionReaction } from '@/lib/graph-animation';

export interface TopicData {
  id: string;
  title: string;
  description: string | null;
  opinions: Opinion[];
  ratings: ChatRating[];
  /** Map of opinionId → last chat message timestamp (ISO string) or null */
  lastChatActivity: Map<string, string | null>;
  /** Set of opinion IDs that are fake (seeded) */
  fakeOpinionIds: Set<string>;
  /**
   * Directed bridging points per opinion: each node only collects the points
   * its counterparts awarded it (respect × difference, rated BY the other side).
   */
  nodePoints: Map<string, number>;
}


export interface ActiveChat {
  chatId: string;
  opinionAId: string;
  opinionBId: string;
  lastActivity: number;
}

export interface MessageAnimationData {
  id: string;
  chatId: string;
  sourceOpinionId: string;
  targetOpinionId: string;
  timestamp: number;
  kind?: 'message' | 'rating' | 'difference_rating';
  content?: string;
  respect?: number;
  disagreement?: number;
  durationMs?: number;
}

export interface OpinionAnimationData {
  id: string;
  opinionId: string;
  text: string;
  timestamp: number;
  durationMs: number;
}

// Seeded random number generator for deterministic fake node ratings
function seededRandom(seed: string): () => number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return function() {
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    hash ^= hash >>> 16;
    return (hash >>> 0) / 0xffffffff;
  };
}

// Generate random ratings for fake nodes
function generateFakeNodeRatings(fakeNodeIds: string[]): ChatRating[] {
  const ratings: ChatRating[] = [];
  
  if (fakeNodeIds.length < 2) return ratings;
  
  // Create deterministic ratings between fake nodes
  for (let i = 0; i < fakeNodeIds.length; i++) {
    for (let j = i + 1; j < fakeNodeIds.length; j++) {
      // IMPORTANT: make the seed order-invariant so all clients generate
      // identical fake ratings regardless of fetch ordering.
      const seedStr = [fakeNodeIds[i], fakeNodeIds[j]].sort().join('-');
      const rng = seededRandom(seedStr);
      
      // Understanding: 0 to 10
      const empathy = Math.round(rng() * 10);
      // Difference: 8 to 10
      const disagreement = Math.round(8 + rng() * 2);
      
      ratings.push({
        opinionA: fakeNodeIds[i],
        opinionB: fakeNodeIds[j],
        empathy,
        disagreement,
      });
    }
  }
  
  return ratings;
}

export function useTopicData(topicId: string) {
  const queryClient = useQueryClient();
  const [activeChats, setActiveChats] = useState<ActiveChat[]>([]);
  const [messageAnimations, setMessageAnimations] = useState<MessageAnimationData[]>([]);
  const [opinionAnimations, setOpinionAnimations] = useState<OpinionAnimationData[]>([]);

  // Per-topic hide setting
  const { data: hideSetting } = useAppSetting(`hide_fake_nodes_${topicId}`);
  const hideFakeNodes = hideSetting?.value === 'true';

  // Clean up stale active chats (older than 3 seconds) and message animations (older than 1 second)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setActiveChats(prev => 
        prev.filter(chat => now - chat.lastActivity < GRAPH_ANIMATION.activeEdgeMs)
      );
      setMessageAnimations(prev =>
        prev.filter(anim => now - anim.timestamp < (anim.durationMs ?? GRAPH_ANIMATION.messageMaxMs))
      );
      setOpinionAnimations(prev => prev.filter(anim => now - anim.timestamp < anim.durationMs));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Subscribe to real-time updates for opinions, ratings, chats, chat_requests, and messages
  useEffect(() => {
    if (!topicId) return;

    // Use unique channel name with timestamp to avoid subscription conflicts across remounts
    const channelName = `topic-${topicId}-realtime-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      // Listen for opinion changes (new nodes, updates, deletes)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'opinions',
          filter: `topic_id=eq.${topicId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as { id?: string; text?: string };
            if (row.id && row.text) {
              const timestamp = Date.now();
              setOpinionAnimations(prev => [...prev, {
                id: `opinion-${row.id}`,
                opinionId: row.id,
                text: row.text,
                timestamp,
                durationMs: readingDuration(row.text, GRAPH_ANIMATION.opinionMinMs, GRAPH_ANIMATION.opinionMaxMs),
              }].slice(-GRAPH_ANIMATION.maxVisibleEvents));
            }
          }
          queryClient.refetchQueries({ queryKey: ['topic', topicId] });
        }
      )
      // Listen for chat rating changes (affects node positions)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_ratings',
        },
        () => {
          queryClient.refetchQueries({ queryKey: ['topic', topicId] });
        }
      )
      // Listen for new/updated chats (new edges)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chats',
          filter: `topic_id=eq.${topicId}`,
        },
        () => {
          queryClient.refetchQueries({ queryKey: ['topic', topicId] });
        }
      )
      // Listen for fake_nodes changes (admin-managed fake opinions)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'fake_nodes',
          filter: `topic_id=eq.${topicId}`,
        },
        () => {
          queryClient.refetchQueries({ queryKey: ['topic', topicId] });
        }
      )
      // Listen for chat_request changes (pending request edges AND accepted edges for graph)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_requests',
          filter: `topic_id=eq.${topicId}`,
        },
        () => {
          queryClient.refetchQueries({ queryKey: ['chatRequests', topicId] });
          queryClient.refetchQueries({ queryKey: ['topic', topicId] });
        }
      )
      // NOTE: opinion_ratings realtime listener intentionally removed.
      // Disagreement ratings change too frequently (slider drags) for realtime.
      // Instead: rater sees immediate update via invalidateQueries in useDisagreementRating,
      // other users see updates via 4-second polling (refetchInterval: 4000).
      .subscribe();

    // Separate broadcast channel for animations (bypasses RLS issues)
    // Use a stable name so useChatMessages can reuse this exact channel instance
    const animChannelName = `topic-${topicId}-animations`;
    const animChannel = supabase
      .channel(animChannelName, {
        config: { broadcast: { self: true } },
      })
      .on('broadcast', { event: 'graph-event' }, (payload) => {
        // Live rating badges reuse the deduplicated simulation event path.
        window.dispatchEvent(new CustomEvent('tt:sim-events', { detail: payload.payload }));
      })
      .on('broadcast', { event: 'message-animation' }, (payload) => {
        const data = payload.payload as {
          sourceOpinionId: string;
          targetOpinionId: string;
          chatId: string;
          content?: string;
        };

        // Add message animation
        const animId = `${data.chatId}-${Date.now()}`;
        const animation: MessageAnimationData = {
          id: animId,
          chatId: data.chatId,
          sourceOpinionId: data.sourceOpinionId,
          targetOpinionId: data.targetOpinionId,
          timestamp: Date.now(),
          kind: 'message',
          content: data.content,
          durationMs: readingDuration(data.content ?? '', GRAPH_ANIMATION.messageMinMs, GRAPH_ANIMATION.messageMaxMs),
        };
        setMessageAnimations(prev => [...prev.filter(event => event.kind === 'difference_rating'), ...prev.filter(event => event.kind !== 'difference_rating').slice(-(GRAPH_ANIMATION.maxVisibleEvents - 1)), animation]);

        // Update active chats
        setActiveChats(prev => {
          const existing = prev.find(c => c.chatId === data.chatId);
          if (existing) {
            return prev.map(c =>
              c.chatId === data.chatId
                ? { ...c, lastActivity: Date.now() }
                : c
            );
          }
          return [...prev, {
            chatId: data.chatId,
            opinionAId: data.sourceOpinionId,
            opinionBId: data.targetOpinionId,
            lastActivity: Date.now(),
          }];
        });

        // Refetch unread messages
        queryClient.refetchQueries({ queryKey: ['unreadMessages', topicId] });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // Register the channel so useChatMessages can reuse it for sending
          setAnimationChannel(topicId, animChannel);
        }
      });

    return () => {
      removeAnimationChannel(topicId);
      supabase.removeChannel(channel);
      supabase.removeChannel(animChannel);
    };
  }, [topicId, queryClient]);

  useEffect(() => {
    if (!topicId) return;
    const seen = new Set<string>();
    const giverEnds = new Map<string, number>();
    const laneEnds = Array<number>(GRAPH_ANIMATION.maxVisibleEvents).fill(0);
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const onSimEvents = (event: Event) => {
      const detail = (event as CustomEvent<{ topicId?: string; events?: Array<Record<string, unknown>> }>).detail;
      if (detail?.topicId && detail.topicId !== topicId) return;
      for (const item of detail?.events ?? []) {
        const id = String(item.id ?? '');
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const timestamp = Date.now();
        if (item.type === 'opinion') {
          const opinionId = String(item.opinionId ?? '');
          const text = String(item.text ?? '');
          if (!opinionId || !text) continue;
          setOpinionAnimations(prev => [...prev, { id, opinionId, text, timestamp, durationMs: readingDuration(text, GRAPH_ANIMATION.opinionMinMs, GRAPH_ANIMATION.opinionMaxMs) }].slice(-GRAPH_ANIMATION.maxVisibleEvents));
          continue;
        }
        const sourceOpinionId = String(item.sourceOpinionId ?? '');
        const targetOpinionId = String(item.targetOpinionId ?? '');
        if (!sourceOpinionId || !targetOpinionId) continue;
        const { activatesChat, ...fields } = graphActivityFields(item);
        const animation: MessageAnimationData = {
          id, chatId: String(item.chatId ?? ''), sourceOpinionId, targetOpinionId, timestamp,
          ...fields,
        };
        if (fields.kind === 'difference_rating') {
          const start = scheduleOpinionReaction(sourceOpinionId, timestamp, giverEnds, laneEnds);
          const timer = setTimeout(() => {
            timers.delete(timer);
            setMessageAnimations(prev => [...prev, { ...animation, timestamp: Date.now() }]);
          }, start - timestamp);
          timers.add(timer);
        } else {
          setMessageAnimations(prev => [...prev.filter(event => event.kind === 'difference_rating'), ...prev.filter(event => event.kind !== 'difference_rating').slice(-(GRAPH_ANIMATION.maxVisibleEvents - 1)), animation]);
        }
        if (activatesChat) setActiveChats(prev => [...prev.filter(chat => chat.chatId !== String(item.chatId ?? '')), {
          chatId: String(item.chatId ?? ''), opinionAId: sourceOpinionId, opinionBId: targetOpinionId, lastActivity: timestamp,
        }]);
      }
    };
    window.addEventListener('tt:sim-events', onSimEvents);
    return () => {
      window.removeEventListener('tt:sim-events', onSimEvents);
      timers.forEach(timer => clearTimeout(timer));
      setMessageAnimations([]);
    };
  }, [topicId]);

  const query = useQuery({
    queryKey: ['topic', topicId],
    enabled: !!topicId,
    // Fallback for browsers/environments where realtime websocket events can be
    // delayed/blocked: keep the graph consistent by periodically refreshing.
    // (Also helps recover from missed events / reconnects.)
    refetchInterval: () => {
      if (typeof document === 'undefined') return false;
      return document.visibilityState === 'visible' ? 4000 : false;
    },
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async (): Promise<TopicData> => {
      // Fetch topic
      const { data: topic, error: topicError } = await supabase
        .from('topics')
        .select('*')
        .eq('id', topicId)
        .maybeSingle();

      if (topicError) throw topicError;
      if (!topic) throw new Error('Topic not found');

      // Fetch ONLY visible opinions for canonical layout (all users see same set)
      const { data: opinions, error: opinionsError } = await supabase
        .from('opinions_public')
        .select('*')
        .eq('topic_id', topicId)
        .eq('visible', true)
        .order('id', { ascending: true });

      if (opinionsError) throw opinionsError;

      // Fetch fake nodes for this topic (used to identify which opinions are fake)
      const { data: fakeNodes, error: fakeNodesError } = await supabase
        .from('fake_nodes')
        .select('opinion_text')
        .eq('topic_id', topicId);

      if (fakeNodesError) throw fakeNodesError;

      // Build a set of fake opinion texts for matching
      const fakeTexts = new Set((fakeNodes || []).map(fn => fn.opinion_text));

      // Fetch canonical graph pairs (empathy from chat_ratings via accepted chat_requests)
      const { data: ratingsData, error: ratingsError } = await supabase
        .rpc('get_graph_pairs', { topic_uuid: topicId });

      if (ratingsError) throw ratingsError;

      // Fetch ALL standalone disagreement ratings for this topic
      // These drive angular separation and are the single source of truth for disagreement
      const { data: opinionRatingsData, error: opinionRatingsError } = await supabase
        .rpc('get_topic_disagreement_pairs', { _topic_id: topicId });

      if (opinionRatingsError) throw opinionRatingsError;

      // Fetch DIRECTED pairs: who rated whom (respect + difference).
      // Each node's points come only from the ratings its counterparts gave it.
      const { data: directedData, error: directedError } = await supabase
        .rpc('get_topic_directed_pairs', { _topic_id: topicId });

      if (directedError) throw directedError;

      const nodePoints = new Map<string, number>();
      const directedSorted = [...(directedData || [])].sort((a, b) => {
        const ka = `${a.rater_opinion_id}|${a.target_opinion_id}`;
        const kb = `${b.rater_opinion_id}|${b.target_opinion_id}`;
        return ka.localeCompare(kb);
      });
      for (const row of directedSorted) {
        const pts = Number(row.empathy ?? 0) * Number(row.disagreement ?? 0);
        nodePoints.set(
          row.target_opinion_id,
          (nodePoints.get(row.target_opinion_id) ?? 0) + pts,
        );
      }



      // Transform opinions to our graph format (including moderation fields)
      const formattedOpinions: Opinion[] = (opinions || []).map(op => ({
        id: op.id,
        text: op.text,
        authorId: op.user_id,
        createdAt: new Date(op.created_at),
        status: op.status as Opinion['status'],
        visible: op.visible ?? true,
        noticeText: op.notice_text ?? undefined,
      }));

      // Identify fake opinion IDs by matching text
      const fakeOpinionIds = new Set<string>();
      for (const op of formattedOpinions) {
        if (fakeTexts.has(op.text)) {
          fakeOpinionIds.add(op.id);
        }
      }

      // Build chat-based ratings (empathy from chats)
      const chatRatingsMap = new Map<string, ChatRating>();
      for (const r of (ratingsData || [])) {
        const key = [r.opinion_a_id, r.opinion_b_id].sort().join('|');
        chatRatingsMap.set(key, {
          opinionA: r.opinion_a_id,
          opinionB: r.opinion_b_id,
          empathy: Number(r.avg_empathy ?? 0),
          disagreement: Number(r.avg_disagreement ?? 5),
        });
      }

      // Aggregate opinion_ratings (disagreement) per pair — average both directions
      const disaggMap = new Map<string, number[]>();
      for (const or of (opinionRatingsData || [])) {
        const key = [or.rater_opinion_id, or.target_opinion_id].sort().join('|');
        if (!disaggMap.has(key)) disaggMap.set(key, []);
        disaggMap.get(key)!.push(or.disagreement);
      }

      // Merge: for each pair, use opinion_ratings disagreement (source of truth)
      // and chat empathy where available. Create synthetic entries for pairs
      // that only have disagreement ratings (no chat).
      const mergedRatingsMap = new Map<string, ChatRating>(chatRatingsMap);

      for (const [key, values] of disaggMap) {
        const avgDisagreement = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
        const [idA, idB] = key.split('|');
        const existing = mergedRatingsMap.get(key);
        if (existing) {
          // Override disagreement with opinion_ratings value
          mergedRatingsMap.set(key, { ...existing, disagreement: avgDisagreement });
        } else {
        // Synthetic entry: no chat, just disagreement rating. Empathy defaults to 0.
          // Marked isSynthetic so it only affects angular positioning, not radial score.
          mergedRatingsMap.set(key, {
            opinionA: idA,
            opinionB: idB,
            empathy: 0,
            disagreement: avgDisagreement,
            isSynthetic: true,
          });
        }
      }

      const allRatings = Array.from(mergedRatingsMap.values());

      // Fetch last chat activity per opinion
      // Get the most recent message timestamp for each opinion via their chats
      const realOpinionIds = formattedOpinions.map(op => op.id);
      const lastChatActivity = new Map<string, string | null>();
      
      if (realOpinionIds.length > 0) {
        const { data: chatActivity } = await supabase
          .from('chats')
          .select('opinion_a_id, opinion_b_id, chat_messages(created_at)')
          .eq('topic_id', topicId)
          .order('created_at', { ascending: false, referencedTable: 'chat_messages' })
          .limit(1, { referencedTable: 'chat_messages' });

        if (chatActivity) {
          for (const chat of chatActivity) {
            const lastMsg = chat.chat_messages?.[0]?.created_at ?? null;
            if (lastMsg) {
              // Update both opinions in the chat
              for (const opId of [chat.opinion_a_id, chat.opinion_b_id]) {
                const existing = lastChatActivity.get(opId);
                if (!existing || lastMsg > existing) {
                  lastChatActivity.set(opId, lastMsg);
                }
              }
            }
          }
        }
      }

      return {
        id: topic.id,
        title: topic.title,
        description: topic.description,
        opinions: formattedOpinions,
        ratings: allRatings,
        lastChatActivity,
        fakeOpinionIds,
        nodePoints,

      };
    },
  });

  // Filter out fake opinions when hide toggle is on
  const filteredData = useMemo(() => {
    if (!query.data) return query.data;
    if (!hideFakeNodes || query.data.fakeOpinionIds.size === 0) return query.data;

    const fakeIds = query.data.fakeOpinionIds;
    const filteredOpinions = query.data.opinions.filter(op => !fakeIds.has(op.id));
    const filteredRatings = query.data.ratings.filter(
      r => !fakeIds.has(r.opinionA) && !fakeIds.has(r.opinionB)
    );

    return {
      ...query.data,
      opinions: filteredOpinions,
      ratings: filteredRatings,
    };
  }, [query.data, hideFakeNodes]);

  // Simulations: the visitor's own opinion and ratings exist only in this browser tab.
  const demoVersion = useDemoVersion();
  const data = useMemo(() => {
    const own = isDemoSession() ? demoOpinion(topicId) : null;
    if (!filteredData || !own) return filteredData;
    const overlay = demoGraphOverlay(getDemoState());
    const nodePoints = new Map(filteredData.nodePoints);
    overlay.points.forEach((value, id) => nodePoints.set(id, (nodePoints.get(id) ?? 0) + value));
    const ownOpinion: Opinion = { id: own.id, text: own.text, authorId: DEMO_USER_ID, createdAt: new Date(own.createdAt), status: 'Visible', visible: true };
    return { ...filteredData, opinions: [...filteredData.opinions, ownOpinion], ratings: [...filteredData.ratings, ...overlay.ratings], nodePoints };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredData, demoVersion, topicId]);

  return {
    ...query,
    data,
    activeChats,
    messageAnimations,
    opinionAnimations,
  };
}

export function useOpinionCount(topicId: string) {
  return useQuery({
    queryKey: ['opinionCount', topicId],
    queryFn: async () => {
      // Use secure view that excludes ip_address
      const { count, error } = await supabase
        .from('opinions_public')
        .select('*', { count: 'exact', head: true })
        .eq('topic_id', topicId);

      if (error) throw error;
      return count || 0;
    },
  });
}
