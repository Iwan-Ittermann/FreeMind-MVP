import type { EventConfig } from '@/config/events/types';
import { useParams } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TTScreenInner } from '@/components/tt/TTScreen';
import { TTHeader } from '@/components/tt/TTHeader';
import { TTSideTabs, TTSideTabsHandle } from '@/components/tt/TTSideTabs';
import { TTBottomPanel } from '@/components/tt/TTBottomPanel';
import { SwipeInterface } from '@/components/tt/swipe/SwipeInterface';
import { TTCenterCTA } from '@/components/tt/TTCenterCTA';

import { useEventTopic } from '@/hooks/useEventTopic';
import { useEventPhase } from '@/hooks/useEventPhaseSettings';
import { useTopicData } from '@/hooks/useTopicData';
import { useTTChats } from '@/hooks/useTTChats';
import { useAuth } from '@/hooks/useAuth';
import { useTTNotifications } from '@/hooks/useTTNotifications';
import { useStoredNotifications } from '@/hooks/useStoredNotifications';
import { useAppBadge } from '@/hooks/useAppBadge';

import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { useIsVerified } from '@/hooks/useIsVerified';
import { getPrefs, setPrefs } from '@/lib/tt-notification-prefs';
import { GraphEdge, GraphNode } from '@/types/graph';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';
import { TTHelpOverlay } from '@/components/tt/TTHelpOverlay';
import { TTOnboardingTour } from '@/components/tt/TTOnboardingTour';
import { useDiscussionTour } from '@/hooks/useDiscussionTour';

import { TTGateOverlay } from '@/components/tt/TTGateOverlay';
import { TTPolarizationPoll } from '@/components/tt/TTPolarizationPoll';
import { TTNudgeHint } from '@/components/tt/TTNudgeHint';
import { useNudgeStage } from '@/hooks/useNudgeStage';
import { TTInstallHint } from '@/components/tt/TTInstallHint';
import { TTFinalCountdown } from '@/components/tt/TTFinalCountdown';
import { TTEndPanel } from '@/components/tt/TTEndPanel';
import { TTModeNotice } from '@/components/tt/TTModeNotice';
import { TTSandboxPassphrase } from '@/components/tt/TTSandboxPassphrase';
import { ReadOnlyProvider } from '@/contexts/ReadOnlyContext';
import { setVerificationBypass } from '@/lib/verification';
import { useSandboxBots } from '@/hooks/useSandboxBots';
import { useTranslation } from 'react-i18next';
import { useArrowModePref } from '@/hooks/useArrowModePref';
import { PASSPHRASE_LOGIN_ENABLED } from '@/lib/constants';
import { TTSimControl } from '@/components/tt/TTSimControl';
import type { SimDataset } from '@/hooks/useSimDataset';
import { cn } from '@/lib/utils';
import { resolveGateVariant } from '@/lib/discussion/gate';
import { useDiscussionViewportLock } from '@/hooks/useDiscussionViewportLock';
import { TTRegisterPrompt } from '@/components/tt/discussion/TTRegisterPrompt';
import { DiscussionPresentationContext, resolveDiscussionPresentation } from '@/contexts/DiscussionPresentationContext';
import wediumScreenBg from '@/assets/wedium-screen-bg.webp.asset.json';
import wediumGraphDisc from '@/assets/wedium-graph-disc.webp.asset.json';
import type { TTBackgroundStyle } from '@/lib/graph-background';
import { hasDevicePassphrase } from '@/lib/device-passphrase';
import { registerPromptState } from '@/lib/register-prompt';
import { useFreeMindTheme } from '@/themes/ThemeContext';
import { isDemoSession, resetDemoSession, setDemoSession } from '@/lib/demo-session';


/**
 * Single-topic mobile UI. This build is locked to the Helsinki event topic (7mm9);
 * multi-topic swipe/loop logic has been removed.
 */
export default function TT({ mode = 'real', eventPreview = false, embedded = false, embedInteractive = false, presentationSlug, simDataset = 'social', graphBackground, nativeEvent }: { nativeEvent?: EventConfig; simDataset?: SimDataset; mode?: 'real' | 'sandbox' | 'archive' | 'sim'; eventPreview?: boolean; embedded?: boolean; embedInteractive?: boolean; presentationSlug?: string; graphBackground?: TTBackgroundStyle }) {
  // Simulations run on an in-memory visitor: no account, nothing saved. Set before any hook reads it.
  setDemoSession(mode === 'sim');
  useEffect(() => {
    setDemoSession(mode === 'sim');
    return () => setDemoSession(false);
  }, [mode]);
  useParams<{ topicId?: string }>(); // single-topic routes; params ignored
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isVerified } = useIsVerified(nativeEvent?.slug);
  const isMobile = useIsMobile();
  const { topic, isLoading: topicLoading, error: topicError, config: eventConfig } = useEventTopic(mode === 'sim' && simDataset === 'august' ? 'sim-august' : mode, nativeEvent);
  const { phase, gated: phaseGated, now } = useEventPhase(eventConfig, nativeEvent?.phase);
  const { arrowMode } = useArrowModePref();
  // Time phases apply to the real question only.
  // Partner demo accounts (password-gated) may use the event topic before it opens.
  const gated = mode === 'real' && phaseGated;
  const isSandbox = mode === 'sandbox';
  const [sandboxGateClosed, setSandboxGateClosed] = useState(false);
  const isArchive = mode === 'archive';
  const isSim = mode === 'sim';
  const swipeMode = !!nativeEvent?.features.swipeInterface && mode === 'real';
  const [swipeCardHeight, setSwipeCardHeight] = useState(270);
  const presentation = nativeEvent ?? resolveDiscussionPresentation(presentationSlug);
  const wediumPresentation = useFreeMindTheme() === 'gradient';
  const promptState = registerPromptState({ signedIn: !!user, hasDevicePassphrase: hasDevicePassphrase(), isParticipant: isVerified });
  // The August archive can be reopened as a second playground: writable for
  // everyone, while everything created during the event stays frozen server-side.
  const archiveOpen = isArchive && !!eventConfig?.archiveOpen;
  const readOnly = (isArchive && !archiveOpen) || nativeEvent?.phase === 'ended';
  const isPlayground = isSandbox || archiveOpen || isSim;
  const activeTopicId = topic?.id ?? '';
  const activeTopicTitle = topic?.title ?? '...';


  const [helpOpen, setHelpOpen] = useState(false);
  const tour = useDiscussionTour();
  const sideTabsRef = useRef<TTSideTabsHandle>(null);
  const activeTourStep = tour.active;



  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [chatNodeId, setChatNodeId] = useState<string | null>(null);
  const [nudgeVisible, setNudgeVisible] = useState(false);
  const [streamActive, setStreamActive] = useState(false);
  const [graphActive, setGraphActive] = useState(true);
  const controlsVisible = !embedded || embedInteractive;


  const { data: activeData, isLoading: activeDataLoading } = useTopicData(activeTopicId);
  

  const visibleOwnOpinionId = useMemo(() => {
    if (!user || !activeData) return null;
    return activeData.opinions.find((o) => o.authorId === user.id)?.id ?? null;
  }, [user, activeData]);
  const { data: directOwnOpinionId = null, isLoading: directOwnOpinionLoading } = useQuery({
    queryKey: ['tt-own-opinion', activeTopicId, user?.id],
    enabled: !!activeTopicId && !!user && mode !== 'sim',
    queryFn: async () => {
       if (!user) return null;
      const { data, error } = await supabase
        .from('opinions_public')
        .select('id')
        .eq('topic_id', activeTopicId)
        .eq('user_id', user.id)
        .eq('visible', true)
        .maybeSingle();

      if (error) throw error;
      return data?.id ?? null;
    },
  });
  const ownOpinionId = visibleOwnOpinionId ?? directOwnOpinionId;
  const hasOwnOpinion = !!ownOpinionId;
  // Mail deep link (?chat=<partner opinion id>): open that chat once the own opinion is known.
  const [deepLinkChat, setDeepLinkChat] = useState<string | null>(() => {
    try { return new URLSearchParams(window.location.search).get('chat'); } catch { return null; }
  });
  useEffect(() => {
    if (!deepLinkChat || mode !== 'real' || !hasOwnOpinion) return;
    const timer = window.setTimeout(() => {
      if (!sideTabsRef.current) return;
      sideTabsRef.current.openChat(deepLinkChat);
      const url = new URL(window.location.href);
      url.searchParams.delete('chat');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      setDeepLinkChat(null);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [deepLinkChat, mode, hasOwnOpinion]);
  const ownOpinionResolved =
    !authLoading && !topicLoading && !activeDataLoading && (!user || !directOwnOpinionLoading);
  // Latch: once resolved, never fall back to "unknown" (transient refetch/error
  // states must not unmount the gate / register notice → visible blinking).
  const ownOpinionKnownRef = useRef(false);
  if (ownOpinionResolved) ownOpinionKnownRef.current = true;
  const ownOpinionKnown = ownOpinionResolved || ownOpinionKnownRef.current;

  // Live browser notifications (foreground) — the persisted list below drives the UI.
  useTTNotifications(activeTopicId);
  const {
    notifications: storedNotifications,
    unreadCount: unreadNotificationCount,
    markAllRead,
  } = useStoredNotifications(activeTopicId);
  const ttNotifications = useMemo(
    () =>
      storedNotifications.map((n) => ({
        id: n.id,
        type: (n.type as 'opinion' | 'chat_request' | 'message' | 'request_accepted') ?? 'message',
        title: n.title,
        body: n.body ?? undefined,
        unread: !n.read_at,
        topicId: n.topic_id ?? undefined,
      })),
    [storedNotifications],
  );

  const { data: unreadMap } = useUnreadMessages(activeTopicId, ownOpinionId);
  const { chats: ttChats } = useTTChats(activeTopicId, unreadMap);
  const { data: nudgeStage = null } = useNudgeStage(activeTopicId, ownOpinionId);

  // After the discussion has ended: winners (top 5 by bridge points) get the
  // prize panel, everyone else the wrap-up panel.
  const discussionEnded =
    mode === 'real' && !!eventConfig?.discussionEndAt && now >= eventConfig.discussionEndAt.getTime();
  const ownRank = useMemo(() => {
    if (!discussionEnded || !ownOpinionId || !activeData) return null;
    const ranked = activeData.opinions
      .filter((o) => !activeData.fakeOpinionIds.has(o.id))
      .map((o) => ({ id: o.id, pts: activeData.nodePoints?.get(o.id) ?? 0 }))
      .sort((a, b) => b.pts - a.pts || a.id.localeCompare(b.id));
    const idx = ranked.findIndex((r) => r.id === ownOpinionId);
    return idx >= 0 ? idx + 1 : null;
  }, [discussionEnded, ownOpinionId, activeData]);

  // The sandbox and the pre-event /go simulation are open to everyone:
  // no email verification nag before the event starts.
  useEffect(() => {
    setVerificationBypass(isPlayground || eventPreview);
    return () => setVerificationBypass(false);
  }, [isPlayground, eventPreview]);

  // Sandbox bots react to human opinions on page load / after submitting.
  // The reopened August question runs without bots.
  useSandboxBots(isSandbox, activeTopicId, hasOwnOpinion, 'sandbox');

  const handleDeleteOwnOpinion = useCallback(async () => {
    if (isDemoSession()) {
      resetDemoSession();
      setSelectedNode(null);
      setChatNodeId(null);
      return;
    }
    const { error } = await supabase.rpc('delete_my_opinion', { _topic_id: activeTopicId });
    if (error) throw error;
    setSelectedNode(null);
    setChatNodeId(null);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tt-own-opinion', activeTopicId, user?.id] }),
      queryClient.invalidateQueries({ queryKey: ['topic', activeTopicId] }),
      queryClient.invalidateQueries({ queryKey: ['tt-chats', activeTopicId] }),
    ]);
  }, [activeTopicId, queryClient, user?.id]);


  // /go preview: opinions only live for one browser session. A new session
  // discards the previous preview opinion before the visitor sees the graph.
  const previewSessionCheckedRef = useRef(false);
  useEffect(() => {
    if (!eventPreview || !ownOpinionKnown || !activeTopicId || previewSessionCheckedRef.current) return;
    previewSessionCheckedRef.current = true;
    const key = `freemind_go_preview_session_${activeTopicId}`;
    let fresh = true;
    try { fresh = !sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
    if (fresh && hasOwnOpinion) void handleDeleteOwnOpinion().catch(() => undefined);
  }, [eventPreview, ownOpinionKnown, activeTopicId, hasOwnOpinion, handleDeleteOwnOpinion]);

  const handleEdgeClick = useCallback((edge: GraphEdge) => {
    if (isMobile && !swipeMode) return;
    sideTabsRef.current?.openReadOnlyChat(edge.source, edge.target);
  }, [isMobile, swipeMode]);
  const totalUnread = useMemo(() => {
    if (!unreadMap) return 0;
    let sum = 0;
    unreadMap.forEach((v) => { sum += v; });
    return sum;
  }, [unreadMap]);

  // Home-screen icon badge: unread notifications + unread chat messages.
  useAppBadge(unreadNotificationCount + totalUnread);



  // Auto-subscribe bell on first opinion
  const prevHasOwnRef = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ownOpinionKnown || !activeTopicId) return;
    const prev = prevHasOwnRef.current;
    prevHasOwnRef.current = hasOwnOpinion;
    if (prev === false && hasOwnOpinion && !isSim) {
      if (!getPrefs(activeTopicId)?.enabled) {
        setPrefs(activeTopicId, { enabled: true });
        window.dispatchEvent(new CustomEvent('tt:subscription-changed', { detail: { topicId: activeTopicId, enabled: true } }));
      }
    }
  }, [hasOwnOpinion, ownOpinionKnown, activeTopicId, isSim]);

  useDiscussionViewportLock();

  // Which blocking gate (if any) applies right now.
  // /test requires a passphrase login first, then the mandatory opinion.
  const gateVariant = resolveGateVariant({
    ownOpinionKnown, hasTopic: !!activeTopicId, readOnly, isSim, isPlayground, sandboxGateClosed,
    gated, phase, isVerified, hasOwnOpinion, mode, passphraseLoginEnabled: PASSPHRASE_LOGIN_ENABLED,
    browseFirst: swipeMode,
  });

  if (nativeEvent && (topicError || (!topicLoading && !topic))) return <div role="alert" className="min-h-screen bg-background text-foreground p-8">{t('admin.fake.noTopic')}</div>;

  return (
    <ReadOnlyProvider value={readOnly}>
    <DiscussionPresentationContext.Provider value={presentation}>
    <div
      className={cn('fixed inset-0 discussion-surround flex items-center justify-center', wediumPresentation && 'wedium-discussion')}
      style={wediumPresentation ? ({
        '--wedium-screen-bg': `url("${wediumScreenBg.url}")`,
        '--wedium-disc': `url("${wediumGraphDisc.url}")`,
      } as React.CSSProperties) : undefined}
    >
      <div
        data-tt-phone-viewport
        className={cn(
          'relative h-[100dvh] w-full shrink-0 bg-background overflow-hidden transition-[max-width] duration-300',
          'max-w-[480px]',
        )}
      >
        <div className="absolute inset-0 overflow-hidden">
          {activeTopicId && (
            <TTScreenInner
              topicId={activeTopicId}
              fitScale={embedded ? 0.8 : 1}
              hue={0}
              selectedNodeId={selectedNode?.id ?? chatNodeId}
              highlightAllNodes={false}
              onNodeSelect={setSelectedNode}
              onEdgeClick={handleEdgeClick}
              arrowMode={isSim || arrowMode}
              hideEmptyBridgingHint={isSim || swipeMode}
              swipeLayout={swipeMode}
              bottomInset={swipeMode ? swipeCardHeight + 88 : 0}
              backgroundVariant={graphBackground}
            />
          )}
        </div>


        {isSim && !embedded && graphActive && !streamActive && (
          <div className={cn('pointer-events-none absolute left-3 z-20 max-w-[calc(100%-1.5rem)] rounded-full border border-border/60 bg-background/90 px-3 py-1 text-[10px] font-medium text-foreground', controlsVisible ? 'top-[108px]' : 'top-[84px]')}>
            {t(simDataset === 'august' ? 'replay.datasetAugust' : 'replay.preview')}
          </div>
        )}


        {/* Persistent chrome */}
        {!controlsVisible && <p className="absolute inset-x-6 top-7 z-20 text-center font-stream-editorial text-xl leading-snug text-foreground">{activeTopicTitle}</p>}
        {controlsVisible && <TTHeader
          topicTitle={activeTopicTitle}
          notifications={ttNotifications}
          onMarkAllRead={markAllRead}
          activeTopicId={activeTopicId}
          onOpenHelp={() => setHelpOpen(true)}
          onRestartTour={() => tour.start()}
          onDeleteOpinion={isPlayground && hasOwnOpinion ? handleDeleteOwnOpinion : undefined}
          passphraseSwitch={isSim && !eventPreview}
          hideEventChannels={eventPreview}
          swipeMode={swipeMode}
        />}
        {/* Stream auskommentiert — Konzept noch nicht ausgereift (Stand 2026-11-11, auf Wunsch von Iwan).
            Wieder aktivieren: TTHeader das onOpenStream-Prop uebergeben, das sideTabsRef.current.openPanel mit 'stream' aufruft. */}
        {controlsVisible && swipeMode && !gateVariant && <SwipeInterface
          ref={sideTabsRef}
          slug={nativeEvent.slug} topicId={activeTopicId} own={ownOpinionId} joined={isVerified}
          opinions={activeData?.opinions ?? []} chats={ttChats}
          selected={selectedNode} onSelect={setSelectedNode} readOnly={readOnly}
          onGraphActive={setGraphActive} onChatActive={setChatNodeId}
          onCardHeight={setSwipeCardHeight} onPanelOpen={() => { tour.close(); setSelectedNode(null); }}
        />}
        {controlsVisible && !swipeMode && <TTSideTabs
          ref={sideTabsRef}
          opinions={activeData?.opinions ?? []}
          chats={ttChats}
          topicId={activeTopicId}
          hasOwnOpinion={hasOwnOpinion && !readOnly}
          myOpinionId={readOnly ? null : ownOpinionId}
          nodePoints={activeData?.nodePoints}
          unreadCount={totalUnread}
          onActiveChatChange={setChatNodeId}
          onPanelOpen={() => { tour.close(); setSelectedNode(null); }}
          onStreamActiveChange={setStreamActive}
          onGraphActiveChange={setGraphActive}


          onOpinionTap={(opinionId) => {
            const op = activeData?.opinions.find((o) => o.id === opinionId);
            if (op) {
              setSelectedNode({ id: op.id, x: 0, y: 0, opinion: op } as GraphNode);
            }
          }}
        />}

        {helpOpen && (
          <TTHelpOverlay
            onClose={() => setHelpOpen(false)}
            opinions={activeData?.opinions ?? []}
            ownOpinionId={ownOpinionId}
          />
        )}
        {!swipeMode && controlsVisible && graphActive && ownOpinionKnown && !hasOwnOpinion && activeTopicId && !gateVariant && !readOnly && !streamActive && (
          promptState !== 'guest' || isPlayground || eventPreview ? (
            <TTCenterCTA
              topicId={activeTopicId}
              topicTitle={activeTopicTitle}
              joinSlug={nativeEvent?.slug}
              highlight={false}
              disableNotificationPrompt={eventPreview}
              lowered={embedded}
              onOpinionCommitted={() => {
                queryClient.invalidateQueries({ queryKey: ['tt-own-opinion', activeTopicId, user?.id] });
                queryClient.invalidateQueries({ queryKey: ['topic', activeTopicId] });
              }}
            />
          ) : (
            <TTRegisterPrompt />
          )
        )}
        {mode === 'real' && !gateVariant && !discussionEnded && (
          <TTFinalCountdown
            endAt={eventConfig?.discussionEndAt}
            visible={!wediumPresentation || (graphActive && !streamActive)}
          />
        )}
        {discussionEnded && !gateVariant && !selectedNode && (
          <TTEndPanel
            isWinner={!!ownRank && ownRank <= 5}
            rank={ownRank}
            ownOpinionId={ownOpinionId}
          />
        )}
        {!swipeMode && controlsVisible && graphActive && hasOwnOpinion && !gateVariant && !selectedNode && !discussionEnded && !isArchive && !streamActive && (
          <TTNudgeHint
            stage={nudgeStage}
            onAction={() => sideTabsRef.current?.openPanel(nudgeStage === 'rate' ? 'opinions' : 'chats')}
            onVisibilityChange={setNudgeVisible}
          />
        )}
        {!swipeMode && controlsVisible && graphActive && hasOwnOpinion && !gateVariant && !selectedNode && !nudgeVisible && !discussionEnded && !isArchive && !streamActive && <TTInstallHint />}



        {!swipeMode && controlsVisible && graphActive && <TTBottomPanel
          topicId={activeTopicId}
          hasOwnOpinion={hasOwnOpinion && !readOnly}
          ownOpinionKnown={ownOpinionKnown}
          ownOpinionId={readOnly ? null : ownOpinionId}
          highlightAddOpinionForm={false}
          highlightLetsChatButton={activeTourStep?.highlight === 'chat'}
          highlightDisagreementScale={activeTourStep?.highlight === 'difference'}

          forceShowAddOpinionForm={false}
          suppressHintPanel={false}
          selected={
            selectedNode
              ? { id: selectedNode.id, text: selectedNode.opinion?.text ?? '' }
              : null
          }
          onLetsChat={(targetOpinionId) => {
            if (!hasOwnOpinion) return;
            sideTabsRef.current?.openChat(targetOpinionId);
            setSelectedNode(null);
          }}
          onOpinionSubmitted={() => setSelectedNode(null)}
          onOpinionCommitted={() => {
            queryClient.invalidateQueries({ queryKey: ['tt-own-opinion', activeTopicId, user?.id] });
            queryClient.invalidateQueries({ queryKey: ['topic', activeTopicId] });
          }}
          onCloseSelection={() => {
            setSelectedNode(null);
          }}
        />}

        {gateVariant && (
          <TTGateOverlay
            variant={gateVariant}
            topicId={activeTopicId}
            topicTitle={activeTopicTitle}
            target={eventConfig?.discussionOpenAt}
            isVerified={isVerified}
            onLoggedIn={() => {
              queryClient.invalidateQueries({ queryKey: ['is-verified'] });
              queryClient.invalidateQueries({ queryKey: ['tt-own-opinion'] });
              queryClient.invalidateQueries({ queryKey: ['topic', activeTopicId] });
            }}
            onSubmitted={() => {
              queryClient.invalidateQueries({ queryKey: ['tt-own-opinion', activeTopicId, user?.id] });
              queryClient.invalidateQueries({ queryKey: ['topic', activeTopicId] });
            }}
            onDismiss={isPlayground ? () => setSandboxGateClosed(true) : undefined}
          />
        )}


        {mode === 'real' && !gateVariant && (nativeEvent?.features.polarizationPoll ?? true) && (
          <TTPolarizationPoll
            userId={user?.id}
            hasOwnOpinion={hasOwnOpinion}
            discussionEndAt={eventConfig?.discussionEndAt}
          />
        )}


        <TTOnboardingTour
          centered={swipeMode}
          open={tour.open}
          step={tour.step}
          totalSteps={tour.totalSteps}
          text={activeTourStep?.text ?? ''}
          onNext={tour.next}
          onDone={tour.close}
        />



        <TTSandboxPassphrase enabled={isPlayground && !eventPreview && !isSim} />

        {(isSandbox || isArchive) && !eventPreview && !streamActive && (
          <TTModeNotice
            mode={isSim ? (simDataset === 'august' ? 'sim-august' : 'sim') : isSandbox ? 'sandbox' : archiveOpen ? 'archive-open' : 'archive'}
            offsetClass={isPlayground && !hasOwnOpinion ? 'bottom-[196px]' : 'bottom-[150px]'}
          />
        )}
        {isSim && <TTSimControl dataset={simDataset} topicId={activeTopicId} compact={!controlsVisible} />}

      </div>
    </div>
    </DiscussionPresentationContext.Provider>
    </ReadOnlyProvider>
  );
}
