import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { getAnimationChannel } from '@/lib/animation-channel';
import { requireVerified } from '@/lib/verification';
import { useTranslation } from 'react-i18next';
import { DEMO_PARTNER_ID, DEMO_USER_ID, addDemoMessage, cannedReplyIndex, getDemoState, givePartnerRespect, isDemoSession, useDemoVersion } from '@/lib/demo-session';

export interface ChatMessage {
  id: string;
  content: string;
  senderId: string;
  isOwn: boolean;
  createdAt: Date;
  replyToId: string | null;
  audioUrl: string | null;
  transcript: string | null;
}

interface ReadOnlyChatMessageRow {
  id: string | null;
  sender_id: string | null;
  content: string | null;
  created_at: string | null;
  reply_to_id: string | null;
  audio_url: string | null;
  transcript: string | null;
}

interface ChatMessageRow {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  reply_to_id?: string | null;
  audio_url?: string | null;
  transcript?: string | null;
}

interface ChatMessagePayloadRow extends ChatMessageRow {
  audio_url: string | null;
  transcript: string | null;
}

interface ChatMessageInsertRow {
  chat_id: string;
  sender_id: string;
  content: string;
  reply_to_id?: string;
  audio_url?: string;
}

interface SupabaseReadOnlyRpc {
  rpc: (
    fn: 'get_readonly_chat_messages',
    args: { _source_opinion_id: string; _target_opinion_id: string },
  ) => Promise<{ data: ReadOnlyChatMessageRow[] | null; error: Error | null }>;
}

interface UseChatMessagesResult {
  messages: ChatMessage[];
  isLoading: boolean;
  sendMessage: (content: string, replyToId?: string | null) => Promise<void>;
  sendVoiceMessage: (audioBlob: Blob) => Promise<void>;
  isSending: boolean;
  isBotTyping: boolean;
  isSimulation: boolean;
}

export function useChatMessages(
  chatId: string | null,
  isBotChat = false,
  broadcastInfo?: { topicId: string; myOpinionId: string; theirOpinionId: string },
  readOnlyPair?: { sourceOpinionId: string; targetOpinionId: string; sourceUserId?: string | null },
): UseChatMessagesResult {
  const { user } = useAuth();
  const { i18n, t } = useTranslation();
  const queryClient = useQueryClient();
  // Simulations: messages live in memory only and the partner answers with canned replies.
  const demo = isDemoSession() && !readOnlyPair;
  const demoVersion = useDemoVersion();
  const demoPartner = broadcastInfo?.theirOpinionId;
  const demoMessages = useMemo((): ChatMessage[] => {
    if (!demo || !demoPartner) return [];
    return (getDemoState().chats.get(demoPartner)?.messages ?? []).map((m) => ({
      id: m.id, content: m.content, senderId: m.own ? DEMO_USER_ID : DEMO_PARTNER_ID, isOwn: m.own,
      createdAt: new Date(m.createdAt), replyToId: m.replyToId, audioUrl: null, transcript: null,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, demoPartner, demoVersion]);
  const emitDemoEvent = (event: Record<string, unknown>) => window.dispatchEvent(new CustomEvent('tt:sim-events', {
    detail: { topicId: broadcastInfo?.topicId, events: [{ id: `demo:${crypto.randomUUID()}`, chatId, ...event }] },
  }));

  const { data: simTopic = false } = useQuery({
    queryKey: ['sim-chat-topic', broadcastInfo?.topicId],
    enabled: !!broadcastInfo?.topicId && !readOnlyPair,
    queryFn: async () => {
      if (!broadcastInfo?.topicId) return false;
      const { data, error } = await supabase.rpc('is_sim_topic', { v_topic: broadcastInfo.topicId });
      if (error) throw error;
      return data === true;
    },
    staleTime: 60_000,
  });
  const isSimulation = demo || simTopic;

  // Fetch existing messages
  // Include user?.id in query key to refetch when user changes (fixes isOwn calculation)
  const { data: dbMessages = [], isLoading: dbLoading } = useQuery({
    queryKey: ['chat-messages', chatId, user?.id, readOnlyPair?.sourceOpinionId, readOnlyPair?.targetOpinionId, readOnlyPair?.sourceUserId],
    queryFn: async () => {
      if (readOnlyPair) {
        const { data, error } = await (supabase as unknown as SupabaseReadOnlyRpc).rpc('get_readonly_chat_messages', {
          _source_opinion_id: readOnlyPair.sourceOpinionId,
          _target_opinion_id: readOnlyPair.targetOpinionId,
        });

        if (error) throw error;

        return (data || [])
          .filter((msg): msg is ReadOnlyChatMessageRow & { id: string; sender_id: string; content: string; created_at: string } => !!msg.id && !!msg.sender_id && !!msg.content && !!msg.created_at)
          .map((msg): ChatMessage => ({
            id: msg.id,
            content: msg.content,
            senderId: msg.sender_id,
            isOwn: msg.sender_id === readOnlyPair.sourceUserId,
            createdAt: new Date(msg.created_at),
            replyToId: msg.reply_to_id ?? null,
            audioUrl: msg.audio_url ?? null,
            transcript: msg.transcript ?? null,
          }));
      }

      if (!chatId || !user?.id) return [];
      
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      
      return data.map((msg): ChatMessage => ({
        id: msg.id,
        content: msg.content,
        senderId: msg.sender_id,
        isOwn: msg.sender_id === user.id,
        createdAt: new Date(msg.created_at),
        replyToId: (msg as ChatMessageRow).reply_to_id ?? null,
        audioUrl: (msg as ChatMessageRow).audio_url ?? null,
        transcript: (msg as ChatMessageRow).transcript ?? null,
      }));
    },
    enabled: !!readOnlyPair || (!!chatId && !!user?.id && !demo),
    refetchInterval: readOnlyPair ? 4000 : false,
  });
  const messages = demo ? demoMessages : dbMessages;
  const isLoading = demo ? false : dbLoading;

  // Mark other user's messages as read when chat is open
  useEffect(() => {
    if (!chatId || !user?.id || readOnlyPair || demo) return;

    const markAsRead = async () => {
      const { error } = await supabase
        .from('chat_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('chat_id', chatId)
        .neq('sender_id', user.id)
        .is('read_at', null);

      if (error) {
        console.error('Failed to mark messages as read:', error);
        return;
      }

      // Force immediate refetch for badge updates
      queryClient.refetchQueries({ queryKey: ['unreadMessages'] });
    };

    markAsRead();
  }, [chatId, user?.id, messages.length, queryClient, readOnlyPair, demo]);

  // Subscribe to real-time updates with unique channel name
  useEffect(() => {
    if (!chatId || readOnlyPair || demo) return;

    const queryKey = ['chat-messages', chatId, user?.id, undefined, undefined, undefined];

    // Use unique channel name with timestamp to avoid subscription conflicts
    const channelName = `chat-messages-${chatId}-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const newMsg = payload.new as ChatMessagePayloadRow;
          const message: ChatMessage = {
            id: newMsg.id,
            content: newMsg.content,
            senderId: newMsg.sender_id,
            isOwn: newMsg.sender_id === user?.id,
            createdAt: new Date(newMsg.created_at),
            replyToId: newMsg.reply_to_id ?? null,
            audioUrl: newMsg.audio_url ?? null,
            transcript: newMsg.transcript ?? null,
          };

          queryClient.setQueryData<ChatMessage[]>(queryKey, (old = []) => {
            if (old.some(m => m.id === message.id)) return old;
            return [...old, message];
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_messages',
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const updated = payload.new as ChatMessagePayloadRow;
          queryClient.setQueryData<ChatMessage[]>(queryKey, (old = []) => {
            return old.map(m => m.id === updated.id ? {
              ...m,
              content: updated.content,
              transcript: updated.transcript ?? null,
              audioUrl: updated.audio_url ?? null,
            } : m);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatId, user?.id, queryClient, readOnlyPair, demo]);

  const [isBotTyping, setIsBotTyping] = useState(false);

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async ({ content, replyToId }: { content: string; replyToId?: string | null }) => {
      if (demo) {
        if (!demoPartner) throw new Error('Cannot send message');
        return addDemoMessage(demoPartner, true, content, replyToId ?? null).id;
      }
      if (!chatId || !user?.id) throw new Error('Cannot send message');
      if (!(await requireVerified())) throw new Error('verification_required');
      
      
      const insertData: ChatMessageInsertRow = {
        chat_id: chatId,
        sender_id: user.id,
        content,
      };
      if (replyToId) insertData.reply_to_id = replyToId;

      const { data, error } = await supabase
        .from('chat_messages')
        .insert(insertData)
        .select('id')
        .single();
      
      if (error) throw error;
      return data.id;
    },
    onSuccess: async (messageId, variables) => {
      if (demo && demoPartner && broadcastInfo) {
        const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
        emitDemoEvent({ type: 'message', sourceOpinionId: broadcastInfo.myOpinionId, targetOpinionId: demoPartner, content: variables.content });
        setIsBotTyping(true);
        try {
          await pause(2200);
          const replies = t('replay.cannedReplies', { returnObjects: true }) as string[];
          const ownCount = getDemoState().chats.get(demoPartner)?.messages.filter((m) => m.own).length ?? 1;
          const reply = replies[cannedReplyIndex(ownCount) % replies.length];
          addDemoMessage(demoPartner, false, reply, messageId);
          emitDemoEvent({ type: 'message', sourceOpinionId: demoPartner, targetOpinionId: broadcastInfo.myOpinionId, content: reply });
        } finally {
          setIsBotTyping(false);
        }
        await pause(1800);
        const respect = givePartnerRespect(demoPartner);
        emitDemoEvent({ type: 'rating', sourceOpinionId: demoPartner, targetOpinionId: broadcastInfo.myOpinionId, respect });
        return;
      }
      // Ensure the new message appears even if realtime is delayed
      queryClient.invalidateQueries({ queryKey: ['chat-messages', chatId] });

      // Broadcast animation event for the graph using the shared channel
      if (broadcastInfo && chatId) {
        try {
          const animChannel = getAnimationChannel(broadcastInfo.topicId);
          if (animChannel) {
            await animChannel.send({
              type: 'broadcast',
              event: 'message-animation',
              payload: {
                sourceOpinionId: broadcastInfo.myOpinionId,
                targetOpinionId: broadcastInfo.theirOpinionId,
                chatId,
                content: variables.content,
              },
            });
          } else {
            console.warn('Animation channel not found for topic:', broadcastInfo.topicId);
          }
        } catch (err) {
          console.error('Failed to broadcast animation:', err);
        }
      }

      // The server validates simulation topic, sender, partner and duplicate replies.
      // Calling for every sent message also covers the first send before topic lookup finishes.
      if (isSimulation) setIsBotTyping(true);
      try {
        if (isSimulation) await new Promise(resolve => setTimeout(resolve, 2200));
        const { error } = await supabase.rpc('reply_to_sim_message', {
          p_message_id: messageId,
          p_language: i18n.language.startsWith('en') ? 'en' : 'de',
        });
        if (error) console.error('Simulation reply failed:', error);
        queryClient.invalidateQueries({ queryKey: ['chat-messages', chatId] });
      } finally {
        if (isSimulation) setIsBotTyping(false);
      }

      // Keep the regular assistant separate from canned simulation participants.
      if (isBotChat && chatId && !isSimulation) {
        setIsBotTyping(true);
        try {
          const { error } = await supabase.functions.invoke('ai-chat', {
            body: { chatId },
          });
          if (error) {
            console.error('AI chat error:', error);
          }
        } catch (err) {
          console.error('Failed to get AI response:', err);
        } finally {
          setIsBotTyping(false);
        }
      }
    },
  });

  const sendMessage = async (content: string, replyToId?: string | null) => {
    await sendMutation.mutateAsync({ content, replyToId });
  };

  const sendVoiceMessage = async (audioBlob: Blob) => {
    if (!chatId || !user?.id || demo) throw new Error('Cannot send voice message');
    if (!(await requireVerified())) throw new Error('verification_required');

    const fileName = `${user.id}/${chatId}/${crypto.randomUUID()}.webm`;

    // 1. Upload to storage
    const { error: uploadError } = await supabase.storage
      .from('voice-messages')
      .upload(fileName, audioBlob, { contentType: 'audio/webm' });

    if (uploadError) throw uploadError;

    // 2. Get public URL
    const { data: urlData } = supabase.storage
      .from('voice-messages')
      .getPublicUrl(fileName);

    const audioUrl = urlData.publicUrl;

    // 3. Insert message with audio_url
    const { data: insertedMsg, error: insertError } = await supabase
      .from('chat_messages')
      .insert({
        chat_id: chatId,
        sender_id: user.id,
        content: '🎤 Voice message',
        audio_url: audioUrl,
      } as ChatMessageInsertRow)
      .select('id')
      .single();

    if (insertError) throw insertError;

    // 4. Broadcast animation
    if (broadcastInfo) {
      try {
        const animChannel = getAnimationChannel(broadcastInfo.topicId);
        if (animChannel) {
          await animChannel.send({
            type: 'broadcast',
            event: 'message-animation',
            payload: {
              sourceOpinionId: broadcastInfo.myOpinionId,
              targetOpinionId: broadcastInfo.theirOpinionId,
              chatId,
              content: 'Voice message',
            },
          });
        }
      } catch (err) {
        console.error('Failed to broadcast animation:', err);
      }
    }

    // 5. Trigger transcription (fire-and-forget)
    supabase.functions.invoke('transcribe-voice', {
      body: { messageId: insertedMsg.id },
    }).catch(err => console.error('Transcription error:', err));
  };

  return {
    messages,
    isLoading,
    sendMessage,
    sendVoiceMessage,
    isSending: sendMutation.isPending,
    isBotTyping,
    isSimulation,
  };
}
