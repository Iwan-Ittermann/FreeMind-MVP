import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { joinEvent } from '@/lib/event-join';
import { getClientIP } from '@/hooks/useClientIP';
import { useSwipeData } from '@/hooks/useSwipeData';
import { listSide, opinionQueue, swipeSide, type SwipeSide } from '@/lib/swipe-opinions';
import type { Opinion, GraphNode } from '@/types/graph';
import type { TTChatListItem, TTSideTabsHandle } from '../panels/types';
import { SwipeOpinionCard } from './SwipeOpinionCard';
import { SwipeChatPanel, type PublicSwipeChat } from './SwipeChatPanel';

interface Props {
  slug: string;
  topicId: string;
  own: string | null;
  /** Already a participant of this event, so posting needs no join step. */
  joined: boolean;
  opinions: Opinion[];
  chats: TTChatListItem[];
  selected: GraphNode | null;
  onSelect: (node: GraphNode | null) => void;
  readOnly: boolean;
  onGraphActive: (active: boolean) => void;
  onChatActive: (id: string | null) => void;
  onCardHeight: (height: number) => void;
  onPanelOpen: () => void;
}

const SIDE_LABEL = { left: 'swipe.differentViews', right: 'swipe.community' } as const;
const REFRESH_KEYS = ['swipeRequests', 'swipePublic', 'swipeEligibility', 'myOpinionRatings', 'ttChats', 'topic', 'tt-own-opinion', 'myOpinionForTopic'];

/** Event-local presentation only; all conversation writes go through the shared server transaction. */
export const SwipeInterface = forwardRef<TTSideTabsHandle, Props>(function SwipeInterface(
  { slug, topicId, own, joined, opinions, chats, selected, onSelect, readOnly, onGraphActive, onChatActive, onCardHeight, onPanelOpen }, ref,
) {
  const { t, i18n } = useTranslation();
  const language = i18n.language.startsWith('de') ? 'de' : 'en';
  const qc = useQueryClient();
  const reduced = useReducedMotion();
  const data = useSwipeData(topicId, own);
  const [tab, setTab] = useState<'graph' | SwipeSide>('graph');
  const [collapsed, setCollapsed] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [skipped, setSkipped] = useState(new Set<string>());
  const [chat, setChat] = useState<string | null>(null);
  const [publicPair, setPublicPair] = useState<PublicSwipeChat | null>(null);
  const [landed, setLanded] = useState<{ side: SwipeSide; n: number } | null>(null);
  const [error, setError] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const seed = useRef(Math.floor(Math.random() * 0x7fffffff));
  const cardRef = useRef<HTMLDivElement>(null);
  // Closes by itself once the freshly posted opinion has arrived.
  const composer = composerOpen && !own;

  const excluded = useMemo(() => new Set([
    ...(data.eligibility?.excluded ?? []),
    ...opinions.filter((o) => o.authorId && data.eligibility?.blocked.has(o.authorId)).map((o) => o.id),
  ]), [opinions, data.eligibility]);
  const queue = useMemo(() => opinionQueue({
    opinions, own, ratings: data.ratings, excluded, skipped,
    counts: data.eligibility?.counts ?? new Map(), leaning: data.eligibility?.leaning, seed: seed.current,
  }), [opinions, own, data.ratings, excluded, skipped, data.eligibility]);
  // Wait for the ratings: otherwise an already rated opinion would flash up first.
  const opinion = selected?.opinion
    ?? opinions.find((o) => o.id === currentId && !excluded.has(o.id) && o.id !== own)
    ?? (data.loading ? null : queue[0] ?? null);

  const requestWith = useCallback((id: string) => data.requests.find((r) => r.requester_opinion_id === id || r.target_opinion_id === id), [data.requests]);
  const sideOf = useCallback((id: string) => listSide(
    data.ratings.get(id), requestWith(id)?.swipe_difference, chats.some((c) => c.theirOpinionId === id && !c.id.startsWith('pending:')),
  ), [data.ratings, requestWith, chats]);

  useEffect(() => { if (!currentId && !data.loading && queue[0]) setCurrentId(queue[0].id); }, [queue, currentId, data.loading]);
  useEffect(() => { setCurrentId(null); setSkipped(new Set()); setComposerOpen(false); }, [topicId]);
  useEffect(() => { onGraphActive(tab === 'graph'); }, [tab, onGraphActive]);
  useEffect(() => { onChatActive(tab === 'graph' ? null : chat); }, [tab, chat, onChatActive]);
  useEffect(() => { if (selected) { setTab('graph'); setCollapsed(false); setComposerOpen(false); setError(false); } }, [selected]);
  // Deep links open before the ratings arrive, and a changed rating moves an open chat.
  useEffect(() => {
    if (tab === 'graph' || !chat) return;
    const side = sideOf(chat);
    if (side && side !== tab) setTab(side);
  }, [chat, tab, sideOf]);
  // The graph keeps its size behind an open list, so returning to it does not jump.
  useEffect(() => {
    const el = cardRef.current;
    if (!el || tab !== 'graph') return;
    const measure = () => onCardHeight(el.offsetHeight + 16);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [tab, onCardHeight]);
  useEffect(() => {
    if (!landed) return;
    const timer = setTimeout(() => setLanded(null), 700);
    return () => clearTimeout(timer);
  }, [landed]);

  const openList = (side: SwipeSide) => { setTab(side); setChat(null); setPublicPair(null); onPanelOpen(); };
  const openChat = (id: string) => { onPanelOpen(); setPublicPair(null); setChat(id); setTab(sideOf(id) ?? 'left'); };
  useImperativeHandle(ref, () => ({
    openChat,
    openReadOnlyChat: (a, b) => {
      const partner = a === own ? b : b === own ? a : null;
      if (partner) { openChat(partner); return; }
      const found = data.publicChats.find((c) => (c.opinion_a_id === a && c.opinion_b_id === b) || (c.opinion_a_id === b && c.opinion_b_id === a));
      if (!found) return;
      openList(swipeSide(found.difference) ?? 'left');
      setPublicPair(found);
    },
    openPanel: () => openList('left'),
  }));

  const refresh = () => Promise.all(REFRESH_KEYS.map((key) => qc.invalidateQueries({ queryKey: [key, topicId] })));

  const save = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: number }) => {
      const { data: response, error } = await supabase.functions.invoke('swipe-introduction', { body: { slug, target: id, difference: value, language } });
      if (error || !response || response.error) throw new Error('swipe_failed');
    },
    onSuccess: (_, { id, value }) => {
      qc.setQueryData(['myOpinionRatings', topicId, own, 0], (previous: Map<string, number> | undefined) => new Map(previous).set(id, value));
      void refresh();
    },
  });

  const post = useMutation({
    mutationFn: async (text: string) => {
      if (readOnly || text.trim().length < 10) throw new Error('invalid_opinion');
      if (own) {
        const { data: rows, error } = await supabase.from('opinions').update({ text: text.trim() }).eq('id', own).select('id');
        if (error || !rows?.length) throw new Error('edit_failed');
        return;
      }
      if (!joined) {
        const result = await joinEvent(slug, language);
        if (result.status !== 'ok') throw new Error('join_failed');
      }
      const { data: id, error } = await supabase.rpc('submit_opinion', { _topic_id: topicId, _text: text.trim(), _ip_address: await getClientIP() });
      if (error) throw error;
      // Lets the graph animate the new face in.
      try { sessionStorage.setItem('tt:fresh-opinion', JSON.stringify({ id, ts: Date.now() })); } catch { /* storage may be blocked */ }
    },
    onSuccess: async () => {
      if (selected?.id === own) onSelect(null);
      void qc.invalidateQueries({ queryKey: ['is-verified'] });
      await refresh();
      toast.success(t('tt.opinionPosted'));
    },
  });

  const act = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'accept' | 'decline' | 'cancel' }) => {
      const { error } = await supabase.rpc('swipe_request_action', { p_request: id, p_action: action });
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const rate = async (value: number) => {
    if (!opinion || !own || readOnly) return;
    setError(false);
    try {
      await save.mutateAsync({ id: opinion.id, value });
    } catch (e) {
      setError(true);
      throw e;
    }
  };
  const advance = () => { setCurrentId(null); onSelect(null); };
  const finished = (value: number) => {
    const side = swipeSide(value);
    if (side) setLanded((previous) => ({ side, n: (previous?.n ?? 0) + 1 }));
    advance();
  };
  const skip = () => {
    if (opinion && opinion.id !== own) setSkipped((previous) => { const next = new Set(previous); next.delete(opinion.id); return next.add(opinion.id); });
    advance();
  };

  /** What waits for the viewer on this side: incoming requests plus unread messages. */
  const waiting = (side: SwipeSide) =>
    data.requests.filter((r) => r.status === 'pending' && r.target_opinion_id === own && sideOf(r.requester_opinion_id) === side).length
    + chats.filter((c) => sideOf(c.theirOpinionId) === side).reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);

  const arrow = (side: SwipeSide) => {
    const count = waiting(side);
    const Icon = side === 'left' ? ArrowLeft : ArrowRight;
    const hit = landed?.side === side;
    return (
      <button type="button" data-tt-help={`swipe-${side}`} aria-label={t(SIDE_LABEL[side])} aria-pressed={tab === side} onClick={() => openList(side)}
        className={`relative flex w-28 flex-col items-center gap-1 pb-1 text-[11px] transition-colors ${tab === side ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
        <span className="relative">
          <motion.span className="block" animate={hit && !reduced ? { scale: [1, 1.5, 1], x: side === 'left' ? [0, -6, 0] : [0, 6, 0] } : { scale: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <Icon size={24} className={hit ? 'text-primary' : ''} />
          </motion.span>
          {hit && !reduced && <motion.span key={landed.n} aria-hidden initial={{ scale: 0.4, opacity: 0.8 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.6 }} className="absolute inset-0 rounded-full border-2 border-primary" />}
          {count > 0 && <span className="absolute -right-3 -top-2 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{count}</span>}
        </span>
        <span>{t(SIDE_LABEL[side])}</span>
      </button>
    );
  };

  return (
    <>
      <div ref={cardRef} className={`absolute inset-x-3 bottom-[calc(88px+env(safe-area-inset-bottom))] z-30 ${tab === 'graph' ? '' : 'invisible'}`}>
        {collapsed ? (
          <motion.button type="button" data-tt-help="swipe-card" onClick={() => setCollapsed(false)}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="mx-auto flex items-center gap-2 rounded-full border border-primary/30 bg-background/90 px-5 py-3 text-sm shadow-lg">
            <Sparkles size={16} />{t('swipe.restore')}
          </motion.button>
        ) : (
          <>
            {(error || data.error) && <p role="alert" className="mb-1 rounded-xl bg-background p-2 text-center text-xs text-destructive">{t(error ? 'swipe.saveFailed' : 'swipe.loadFailed')}</p>}
            <SwipeOpinionCard
              key={opinion?.id ?? 'empty'}
              opinion={opinion} own={!!own && opinion?.id === own} hasOwn={!!own} readOnly={readOnly}
              rating={opinion ? data.ratings.get(opinion.id) : undefined}
              busy={save.isPending || post.isPending} composer={composer} onComposer={setComposerOpen}
              onPost={async (text) => { try { await post.mutateAsync(text); } catch { toast.error(t('tt.opinionFailed')); } }}
              onSave={rate} onSkip={skip} onFinished={finished}
              onCollapse={() => { setCollapsed(true); setComposerOpen(false); onSelect(null); }}
              onReportClosed={() => void qc.invalidateQueries({ queryKey: ['swipeEligibility', topicId] })}
            />
          </>
        )}
      </div>

      {(['left', 'right'] as const).map((side) => (
        <motion.div key={side} initial={false}
          animate={reduced ? { opacity: tab === side ? 1 : 0 } : { x: tab === side ? '0%' : side === 'left' ? '-105%' : '105%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          // Hidden after sliding out, so neither focus nor screen readers reach a closed list.
          style={{ visibility: tab === side ? 'visible' : 'hidden', transition: `visibility 0s ${tab === side ? '0s' : '0.35s'}` }}
          className="absolute inset-x-0 top-[112px] bottom-[calc(88px+env(safe-area-inset-bottom))] z-30">
          <SwipeChatPanel
            side={side} own={own} opinions={opinions} ratings={data.ratings} requests={data.requests} publicChats={data.publicChats} chats={chats} sideOf={sideOf}
            selected={tab === side ? chat : null} onSelected={(id) => { setChat(id); setPublicPair(null); }}
            publicSelected={tab === side ? publicPair : null} onPublicSelected={setPublicPair}
            onAction={async (id, action) => { try { await act.mutateAsync({ id, action }); } catch { toast.error(t('swipe.actionFailed')); } }}
            readOnly={readOnly}
          />
        </motion.div>
      ))}

      <nav aria-label={t('swipe.navigation')} className="absolute inset-x-0 bottom-0 z-40 flex items-end justify-between border-t border-border/30 bg-background/90 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-xl">
        {arrow('left')}
        <motion.button type="button" data-tt-help="graph-tab" aria-label={t('swipe.graph')} aria-pressed={tab === 'graph'} whileTap={reduced ? undefined : { scale: 0.88 }}
          onClick={() => { setTab('graph'); setChat(null); setPublicPair(null); }}
          className="relative -mt-8 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-primary/50 bg-background text-primary shadow-[0_0_28px_hsl(var(--primary)/0.45)]">
          <Sparkles size={26} />
          {!reduced && (
            <motion.span aria-hidden animate={{ rotate: 360 }} transition={{ duration: 9, repeat: Infinity, ease: 'linear' }} className="pointer-events-none absolute inset-0">
              <motion.span animate={{ opacity: [0.2, 1, 0.2], scale: [0.6, 1.2, 0.6] }} transition={{ duration: 1.8, repeat: Infinity }} className="absolute -top-1 left-1/2 h-1.5 w-1.5 rounded-full bg-primary" />
              <motion.span animate={{ opacity: [1, 0.2, 1], scale: [1.1, 0.5, 1.1] }} transition={{ duration: 2.3, repeat: Infinity }} className="absolute bottom-1 left-1 h-1 w-1 rounded-full bg-secondary" />
              <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.4, repeat: Infinity }} className="absolute bottom-2 right-0 h-1 w-1 rounded-full bg-primary" />
            </motion.span>
          )}
        </motion.button>
        {arrow('right')}
      </nav>
    </>
  );
});
