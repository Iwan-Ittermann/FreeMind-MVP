import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { MotionValue } from 'framer-motion';
import { useTopicData } from '@/hooks/useTopicData';
import { useAuth } from '@/hooks/useAuth';
import { OpinionGraph } from '@/components/graph/OpinionGraph';
import { TTBackground } from './TTBackground';
import { useTranslation } from 'react-i18next';
import { GraphEdge, GraphNode } from '@/types/graph';
import { useChatArrows } from '@/hooks/useChatArrows';
import type { TTBackgroundStyle } from '@/lib/graph-background';
import { useGraphBackground } from '@/themes/ThemeContext';
import { useStreamFocus } from '@/hooks/useStreamFocus';
import { useStreamSpiralPref } from '@/hooks/useStreamSpiralPref';
import { useGraphVisuals } from '@/contexts/DiscussionPresentationContext';

interface TTScreenInnerProps {
  topicId: string;
  backgroundVariant?: TTBackgroundStyle;
  hue?: number;
  /** Provided by parent scroll container. Used for parallax. */
  scrollYProgress?: MotionValue<number>;
  /** Section index (0 = first in window). */
  index?: number;
  selectedNodeId: string | null;
  onNodeSelect: (node: GraphNode | null) => void;
  onEdgeClick?: (edge: GraphEdge) => void;
  highlightAllNodes?: boolean;
  /** Experimental: render all chats as short directional arrows. */
  arrowMode?: boolean;
  /** Hide the node-state legend (e.g. on /sim). */
  hideLegend?: boolean;
  hideEmptyBridgingHint?: boolean;
  /** Shrinks rings and graph together (e.g. small embeds) so outer faces and counters stay on screen. */
  fitScale?: number;
  /** Called from parent so it can read opinions for the side panel. */
  onDataReady?: (data: ReturnType<typeof useTopicData>['data']) => void;
}

/**
 * Inner TT section: background + graph only. No chrome (header/tabs/panel).
 */
function TTScreenInnerImpl({
  topicId,
  hue = 0,
  selectedNodeId,
  onNodeSelect,
  onEdgeClick,
  highlightAllNodes = false,
  arrowMode = false,
  hideLegend = false,
  hideEmptyBridgingHint = false,
  backgroundVariant,
  fitScale = 1,
}: TTScreenInnerProps) {
  const { t } = useTranslation();
  const wedium = useGraphVisuals().background === 'wedium-rings';
  const { user } = useAuth();
  const { data, activeChats, messageAnimations, opinionAnimations } = useTopicData(topicId);
  const { data: chatArrows } = useChatArrows(topicId);
  const ratedAnimations = useMemo(() => messageAnimations.map(event => ({
    ...event,
    disagreement: event.disagreement ?? chatArrows?.find(arrow => arrow.fromOpinionId === event.sourceOpinionId && arrow.toOpinionId === event.targetOpinionId)?.givenDifference,
  })), [messageAnimations, chatArrows]);
  const bgStyle = useGraphBackground();
  const stream = useStreamFocus(topicId);
  const { showStreamSpiral } = useStreamSpiralPref();

  const streamSpiral = useMemo(() => {
    if (!showStreamSpiral || stream.n === 0) return undefined;
    const focusPos = stream.current
      ? stream.candidatePositions.get(stream.current.nodeId) ?? null
      : null;
    return {
      points: stream.points,
      currentIndex: stream.currentIndex,
      focus: focusPos,
    };
  }, [showStreamSpiral, stream.n, stream.points, stream.current, stream.currentIndex, stream.candidatePositions]);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<number>(0);
  const [phoneViewportW, setPhoneViewportW] = useState<number>(0);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const next = Math.round(Math.min(rect.width, rect.height));
      if (next > 0) setSize(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = wrapperRef.current?.closest('[data-tt-phone-viewport]') as HTMLElement | null;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const next = Math.round(rect.width);
      if (next > 0) setPhoneViewportW(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Convert background landmarks to graph-SVG px.
  // Background SVG is sized so the blue ring (r=300 of viewBox 1000) spans the
  // TT phone viewport width, not the desktop browser width.
  // Rcore = 140 viewBox-units → coreR_vw ≈ 23.33vw → (140/600) × viewportW px
  // Rblue = 300 → 50vw → (300/600) × viewportW
  // Rwhite = 360 → 60vw → (360/600) × viewportW
  const ttLandmarks = useMemo(() => {
    if (!phoneViewportW) return undefined;
    const w = phoneViewportW * fitScale;
    return {
      coreR: (140 / 600) * w,
      blueR: (300 / 600) * w,
      whiteR: (360 / 600) * w,
    };
  }, [phoneViewportW, fitScale]);

  const ownOpinionId = user
    ? data?.opinions.find((o) => o.authorId === user.id)?.id ?? null
    : null;

  // Empty-state: no real chat empathy anywhere for this topic yet, so
  // totalPoints is 0 for every node and the graph has no gravitational anchor.
  const hasAnyBridging = useMemo(() => {
    for (const pts of (data?.nodePoints ?? new Map()).values()) {
      if (pts > 0) return true;
    }
    return false;
  }, [data?.nodePoints]);
  const showEmptyBridgingHint = !hideEmptyBridgingHint && !!data && (data.opinions?.length ?? 0) >= 2 && !hasAnyBridging;


  return (
    <section
      data-tt-topic={topicId}
      data-tt-real-topic={topicId}
      className="relative w-full h-[100dvh] snap-start snap-always overflow-hidden"
      style={{ contain: 'layout size', transform: 'translateZ(0)', scrollSnapStop: 'always' }}
    >
      {/* Full-bleed background, sized so the blue ring spans the viewport width.
          Lives outside the graph wrapper so it isn't clipped. */}
      {wedium ? <div className="wedium-graph-background absolute inset-0" style={{ '--wedium-disc-scale': fitScale } as CSSProperties} aria-hidden /> : <TTBackground hue={hue} viewportWidth={phoneViewportW * fitScale} variant={backgroundVariant ?? bgStyle} />}

      {/* Zone labels are intentionally hidden in the Helsinki event build (introduced via help overlay). */}

      {/* Graph stays centered in its own square wrapper. Both the background's
          dark core and this wrapper are centered on the section, so they align. */}
      <div className="absolute inset-0 z-10 flex items-center justify-center overflow-visible">
        <div
          ref={wrapperRef}
          className="relative overflow-visible"
          style={{
            width: 'min(85%, 480px)',
            aspectRatio: '1 / 1',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Graph layer — sized to match wrapper so SVG center aligns with background center */}
          {size > 0 && ttLandmarks && (
            <div data-tt-graph className="absolute inset-0 flex items-center justify-center overflow-visible will-change-transform">
              <OpinionGraph
                opinions={data?.opinions ?? []}
                ratings={data?.ratings ?? []}
                activeChats={activeChats}
                messageAnimations={ratedAnimations}
                 opinionAnimations={opinionAnimations}
                currentUserId={user?.id}
                currentUserOpinionId={ownOpinionId}
                onNodeSelect={onNodeSelect}
                onEdgeClick={onEdgeClick}
                selectedNodeId={selectedNodeId}
                highlightAllNodes={highlightAllNodes}
                width={size}
                height={size}
                showLabels="none"
                chrome="naked"
                ttMode
                ttLandmarks={ttLandmarks}
                nodePoints={data?.nodePoints}
                chatArrows={arrowMode ? chatArrows ?? [] : undefined}
                streamSpiral={streamSpiral}
              />

            </div>
          )}
        </div>
      </div>
      {/* Legend: how to read node states — must sit above the bottom bar
          (bar: bottom 33px + 48px height) and never be covered. */}
      {!selectedNodeId && !hideLegend && (
      <div className="absolute inset-x-0 bottom-[86px] z-20 flex justify-center px-4 pointer-events-none">
        <div className="flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl bg-background/50 px-3 py-1 text-[9px] text-foreground/60 backdrop-blur-sm">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            {t('tt.legendOnline')}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full border border-dashed border-foreground/50" />
            {t('tt.legendInactive')}
          </span>
          {arrowMode && (
            <>
              <span>{t('tt.legendArrowLength')}</span>
              <span>{t('tt.legendArrowColor')}</span>
            </>
          )}
        </div>
      </div>
      )}




      {/* Empty-state hint: shown while no chat has produced an empathy rating yet.
          Non-blocking, subtle, disappears automatically once the first bridging
          rating arrives (via the 4s refetch in useTopicData). */}
      {showEmptyBridgingHint && (
        <div
          className="absolute inset-x-0 z-20 mx-auto px-6 text-center pointer-events-none animate-fade-in"
          style={{ top: phoneViewportW ? `calc(50% - ${phoneViewportW * 0.05}px)` : '48%' }}
        >
          <div className="mx-auto max-w-[80%]">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70">
              {t('tt.emptyBridgingTitle')}
            </div>
            <div className="mt-1 text-[11px] leading-snug text-foreground/55">
              {t('tt.emptyBridgingBody')}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Memoized so re-renders of sibling sections (during swipe) don't cascade.
 */
export const TTScreenInner = memo(TTScreenInnerImpl, (prev, next) => {
  return (
    prev.topicId === next.topicId &&
    prev.selectedNodeId === next.selectedNodeId &&
    prev.highlightAllNodes === next.highlightAllNodes &&
    prev.arrowMode === next.arrowMode &&
    prev.hideEmptyBridgingHint === next.hideEmptyBridgingHint &&
    prev.backgroundVariant === next.backgroundVariant &&
    prev.hue === next.hue
  );
});

// Backwards compatibility — no other route uses TTScreen, but keep the named export.
export const TTScreen = TTScreenInner;
