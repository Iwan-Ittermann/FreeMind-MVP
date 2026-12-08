import { useState, useImperativeHandle, useEffect, useMemo, type ForwardedRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMyOpinionRatings } from '@/hooks/useTTChats';
import { useAllTopicChats, type AllTopicChatItem } from '@/hooks/useAllTopicChats';
import { useStreamFocus } from '@/hooks/useStreamFocus';
import { useReadOnlyTopic } from '@/contexts/ReadOnlyContext';
import type { TTSideTabsProps, TTSideTabsHandle, TTTab, ChatScope, OpinionSort } from './types';

export function useTTSideTabsController(
    {
      opinions = [],
      chats = [],
      topicId,
      hasOwnOpinion = false,
      myOpinionId = null,
      nodePoints,
      onOpinionTap,
      unreadCount = 0,
      onActiveChatChange,
      onPanelOpen,
      onStreamActiveChange,
      onGraphActiveChange,
    }: TTSideTabsProps,
    ref: ForwardedRef<TTSideTabsHandle>,
  ) {
    const { t } = useTranslation();
    const readOnly = useReadOnlyTopic();
    const [tab, setTab] = useState<TTTab>('graph');
    const [chatScope, setChatScope] = useState<ChatScope>(readOnly || !hasOwnOpinion ? 'all' : 'mine');
    const [activeChatOpinionId, setActiveChatOpinionId] = useState<string | null>(null);
    const [activeAllChat, setActiveAllChat] = useState<AllTopicChatItem | null>(null);
    const [chatSearch, setChatSearch] = useState('');
    const [opinionSearch, setOpinionSearch] = useState('');
    const [opinionSort, setOpinionSort] = useState<OpinionSort>('difference');
    const [expandedOpinionId, setExpandedOpinionId] = useState<string | null>(null);

    const { data: myRatings } = useMyOpinionRatings(topicId, myOpinionId);
    const { data: allChats = [] } = useAllTopicChats(topicId, tab === 'chats' && chatScope === 'all');
    const stream = useStreamFocus(topicId);
    const [selectedStreamIndex, setSelectedStreamIndex] = useState<number | null>(null);

    const opinionTextById = useMemo(
      () => new Map(opinions.map((o) => [o.id, o.text])),
      [opinions],
    );

    const formatCountdown = (ms: number) => {
      const totalSec = Math.max(0, Math.ceil(ms / 1000));
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      return h > 0
        ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : `${m}:${String(s).padStart(2, '0')}`;
    };

    useImperativeHandle(ref, () => ({
      openChat(opinionId: string) {
        if (!hasOwnOpinion) return;
        setTab('chats');
        setChatScope('mine');
        setActiveAllChat(null);
        setActiveChatOpinionId(opinionId);
      },
      openReadOnlyChat(opinionAId: string, opinionBId: string) {
        setTab('chats');
        setChatScope('all');
        setActiveChatOpinionId(null);
        setActiveAllChat({ id: `${opinionAId}:${opinionBId}`, opinionAId, opinionBId, title: null, opinionAText: '', opinionBText: '', lastMessage: null, lastMessageAt: null, messageCount: 0 });
        onPanelOpen?.();
      },
      openPanel(panel: 'opinions' | 'stream' | 'chats') {
        setActiveAllChat(null);
        setActiveChatOpinionId(null);
        if (panel === 'chats') setChatScope(readOnly || !hasOwnOpinion ? 'all' : 'mine');
        setTab(panel);
        onPanelOpen?.();
      },

    }), [hasOwnOpinion, onPanelOpen, readOnly]);

    // Notify parent which chat (= which node) is currently open, for glow effect.
    useEffect(() => {
      const id = tab === 'chats' && chatScope === 'mine' ? activeChatOpinionId : null;
      onActiveChatChange?.(id);
    }, [tab, chatScope, activeChatOpinionId, onActiveChatChange]);

    useEffect(() => {
      onStreamActiveChange?.(tab === 'stream');
      return () => onStreamActiveChange?.(false);
    }, [tab, onStreamActiveChange]);
    useEffect(() => { onGraphActiveChange?.(tab === 'graph'); }, [tab, onGraphActiveChange]);

    const selectedStreamEntry = useMemo(() => {
      if (selectedStreamIndex == null) return stream.current;
      return stream.entries.find((entry) => entry.index === selectedStreamIndex) ?? stream.current;
    }, [selectedStreamIndex, stream]);

    const upcomingStreamEntries = useMemo(
      () => stream.entries.filter((entry) => entry.index > stream.currentIndex).slice(0, 3),
      [stream.currentIndex, stream.entries],
    );


    const filteredChats = useMemo(() => {
      const q = chatSearch.trim().toLowerCase();
      if (!q) return chats;
      return chats.filter((c) =>
        [c.opinionText, c.lastMessage ?? '', c.draft ?? '']
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }, [chats, chatSearch]);

    const filteredAllChats = useMemo(() => {
      const q = chatSearch.trim().toLowerCase();
      if (!q) return allChats;
      return allChats.filter((c) =>
        [c.opinionAText, c.opinionBText, c.lastMessage ?? '']
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }, [allChats, chatSearch]);


    const startedOpinionIds = useMemo(
      () => new Set(chats.filter((c) => c.started).map((c) => c.theirOpinionId)),
      [chats],
    );

    const visibleOpinions = useMemo(() => {
      const q = opinionSearch.trim().toLowerCase();
      let list = opinions.filter((op) => op.id !== myOpinionId);
      if (q) list = list.filter((op) => op.text.toLowerCase().includes(q));
      const sorted = [...list];
      sorted.sort((a, b) => {
        if (opinionSort === 'difference') {
          const ra = myRatings?.get(a.id);
          const rb = myRatings?.get(b.id);
          if (ra == null && rb == null) return a.id.localeCompare(b.id);
          if (ra == null) return 1;
          if (rb == null) return -1;
          if (rb !== ra) return rb - ra;
          return a.id.localeCompare(b.id);
        }
        if (opinionSort === 'new') {
          const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          if (tb !== ta) return tb - ta;
          return a.id.localeCompare(b.id);
        }
        const pa = nodePoints?.get(a.id) ?? 0;
        const pb = nodePoints?.get(b.id) ?? 0;
        if (pb !== pa) return pb - pa;
        return a.id.localeCompare(b.id);
      });
      return sorted;
    }, [opinions, opinionSearch, opinionSort, myRatings, nodePoints, myOpinionId]);

    const sortLabel: Record<OpinionSort, string> = {
      difference: t('tt.sortDifference', 'Unterschied'),
      new: t('tt.sortNewest', 'Neueste'),
      score: t('tt.sortScore', 'Punkte'),
    };

    return { t, readOnly, tab, setTab, chatScope, setChatScope, activeChatOpinionId, setActiveChatOpinionId, activeAllChat, setActiveAllChat, chatSearch, setChatSearch, opinionSearch, setOpinionSearch, opinionSort, setOpinionSort, expandedOpinionId, setExpandedOpinionId, myRatings, stream, selectedStreamEntry, upcomingStreamEntries, opinionTextById, formatCountdown, setSelectedStreamIndex, filteredChats, filteredAllChats, startedOpinionIds, visibleOpinions, sortLabel };
}

export type TTSideTabsController = ReturnType<typeof useTTSideTabsController>;
