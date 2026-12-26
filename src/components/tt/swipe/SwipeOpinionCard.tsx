import { useEffect, useRef, useState } from 'react';
import { animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { ChevronDown, Flag, PenLine, SkipForward } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ReportDialog } from '@/components/moderation/ReportDialog';
import type { Opinion } from '@/types/graph';
import { dragDifference, sliderDifference, swipeSide } from '@/lib/swipe-opinions';

interface Props {
  opinion: Opinion | null;
  own: boolean;
  hasOwn: boolean;
  readOnly: boolean;
  rating: number | undefined;
  busy: boolean;
  composer: boolean;
  onComposer: (open: boolean) => void;
  onPost: (text: string) => Promise<void>;
  onSave: (value: number) => Promise<void>;
  onSkip: () => void;
  onCollapse: () => void;
  onFinished: (value: number) => void;
  onReportClosed: () => void;
}

/** Releasing closer than this returns the card instead of rating. */
const RELEASE_DISTANCE = 60;
const SPRING = { type: 'spring', stiffness: 380, damping: 32 } as const;

/** Where a rated card lands: its list arrow, or the opinion's own face when neutral. */
function flightTarget(value: number, opinionId: string): Element | null {
  const side = swipeSide(value);
  return document.querySelector(side ? `[data-tt-help="swipe-${side}"]` : `[data-tt-node-id="${opinionId}"]`);
}

export function SwipeOpinionCard({ opinion, own, hasOwn, readOnly, rating, busy, composer, onComposer, onPost, onSave, onSkip, onCollapse, onFinished, onReportClosed }: Props) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [value, setValue] = useState(rating ?? 5);
  const [text, setText] = useState(own ? opinion?.text ?? '' : '');
  const [report, setReport] = useState(false);
  const [flying, setFlying] = useState(false);
  const flyingRef = useRef(false);
  const pointerRef = useRef(false);
  const cardRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const dragControls = useDragControls();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const opacity = useMotionValue(1);
  const rotate = useTransform(x, [-160, 160], [-9, 9], { clamp: true });
  const leftTint = useTransform(x, [-140, -20], [1, 0]);
  const rightTint = useTransform(x, [20, 140], [0, 1]);

  const locked = busy || flying;
  const rateable = !!opinion && !own && !readOnly && !composer;

  useEffect(() => { setValue(rating ?? 5); }, [rating]);
  useEffect(() => { if (composer) textRef.current?.focus({ preventScroll: true }); }, [composer]);

  const fly = async (v: number) => {
    const card = cardRef.current?.getBoundingClientRect();
    const target = opinion ? flightTarget(v, opinion.id)?.getBoundingClientRect() : undefined;
    if (reduced || !card || !target) {
      await animate(opacity, 0, { duration: 0.2 });
      return;
    }
    const move = { duration: 0.45, ease: [0.5, 0, 0.75, 0.4] } as const;
    await Promise.all([
      animate(x, x.get() + target.left + target.width / 2 - card.left - card.width / 2, move),
      animate(y, y.get() + target.top + target.height / 2 - card.top - card.height / 2, move),
      animate(scale, 0.08, move),
      animate(opacity, 0, { duration: 0.15, delay: 0.32 }),
    ]);
  };
  const comeBack = () => {
    animate(x, 0, SPRING); animate(y, 0, SPRING); animate(scale, 1, SPRING); animate(opacity, 1, { duration: 0.15 });
  };

  const commit = async (v: number) => {
    if (busy || flyingRef.current || !rateable) return;
    setValue(v);
    // The chosen value stays on the slider, so nothing is lost while writing the own opinion.
    if (!hasOwn) { onComposer(true); return; }
    flyingRef.current = true;
    setFlying(true);
    try {
      await Promise.all([onSave(v), fly(v)]);
      onFinished(v);
    } catch {
      comeBack();
    } finally {
      flyingRef.current = false;
      setFlying(false);
    }
  };

  const skip = async () => {
    if (flyingRef.current) return;
    if (opinion && !reduced) await Promise.all([animate(y, 24, { duration: 0.16 }), animate(opacity, 0, { duration: 0.16 })]);
    onSkip();
    // The same card returns when it was the only one left.
    comeBack();
  };

  const title = composer ? 'swipe.postFirst' : own ? 'swipe.own' : 'swipe.card';
  const unsent = rateable && hasOwn && value !== (rating ?? 5) && !flying;

  return (
    <motion.div initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING}>
      <motion.section
        ref={cardRef}
        data-testid="swipe-card"
        data-tt-help="swipe-card"
        aria-label={t(title)}
        style={{ x, y, scale, opacity, rotate: reduced ? 0 : rotate }}
        className="relative overflow-hidden rounded-3xl border border-primary/25 bg-background/95 p-4 shadow-xl backdrop-blur-xl"
        drag={rateable && !locked ? 'x' : false}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDrag={(_, info) => setValue(dragDifference(info.offset.x))}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) >= RELEASE_DISTANCE) void commit(dragDifference(info.offset.x));
          else setValue(rating ?? 5);
        }}
      >
        <motion.div aria-hidden style={{ opacity: leftTint }} className="pointer-events-none absolute inset-0 bg-gradient-to-r from-secondary/40 to-transparent" />
        <motion.div aria-hidden style={{ opacity: rightTint }} className="pointer-events-none absolute inset-0 bg-gradient-to-l from-primary/40 to-transparent" />

        <div className="relative">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t(title)}</span>
            <div className="flex items-center">
              {opinion && !own && !composer && hasOwn && (
                <button type="button" aria-label={t('tt.report')} onClick={() => setReport(true)} className="rounded-full p-2 hover:text-foreground"><Flag size={14} /></button>
              )}
              <button type="button" aria-label={t('swipe.collapse')} onClick={onCollapse} disabled={locked} className="rounded-full p-2 hover:text-foreground"><ChevronDown size={16} /></button>
            </div>
          </div>

          {composer || own ? (
            <>
              <p className="mb-2 text-xs text-muted-foreground">{t(composer ? 'swipe.postExplanation' : 'swipe.editHint')}</p>
              <Textarea ref={textRef} aria-label={t('swipe.opinionText')} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} className="h-24 resize-none" disabled={readOnly || busy} />
              {!readOnly && (
                <div className="mt-2 flex gap-2">
                  {composer && <Button type="button" variant="ghost" disabled={busy} className="rounded-full" onClick={() => onComposer(false)}>{t('common.back')}</Button>}
                  <Button type="button" disabled={busy || text.trim().length < 10} className="flex-1 rounded-full" onClick={() => void onPost(text)}>{t(own ? 'swipe.saveOpinion' : 'tt.post')}</Button>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Fixed height: the graph above must not jump from one opinion to the next. */}
              <div
                data-testid="swipe-text"
                onPointerDown={(e) => { if (rateable && !locked) dragControls.start(e); }}
                style={{ touchAction: 'pan-y' }}
                className={`flex h-[min(104px,14dvh)] select-none overflow-y-auto overscroll-contain px-2 text-center text-[15px] leading-relaxed ${rateable ? 'cursor-grab active:cursor-grabbing' : ''}`}
              >
                <p className="m-auto w-full py-1">{opinion?.text ?? t('swipe.caughtUp')}</p>
              </div>
              {rateable && (
                <>
                  <div
                    className="mt-3 px-1"
                    onPointerDownCapture={() => { pointerRef.current = true; }}
                    onKeyDownCapture={(e) => {
                      pointerRef.current = false;
                      if (e.key === 'Enter') void commit(value);
                    }}
                  >
                    <Slider
                      aria-label={t('swipe.slider')}
                      min={0} max={10} step={1}
                      value={[10 - value]}
                      disabled={locked}
                      onValueChange={(v) => setValue(sliderDifference(v[0]))}
                      // Arrow keys only move the slider; Enter or the button below sends.
                      onValueCommit={(v) => { if (pointerRef.current) void commit(sliderDifference(v[0])); }}
                      className="[&>span:first-child>span]:bg-transparent [&>span:first-child]:bg-gradient-to-r [&>span:first-child]:from-secondary [&>span:first-child]:via-muted [&>span:first-child]:to-primary"
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-3 items-center text-[11px] text-muted-foreground">
                    <span className={value > 5 ? 'font-semibold text-foreground' : ''}>{t('swipe.disagree')}</span>
                    <button type="button" disabled={locked} onClick={() => void commit(5)} className="justify-self-center rounded-full px-3 py-1 hover:text-foreground">{t('swipe.neutral')}</button>
                    <span className={`text-right ${value < 5 ? 'font-semibold text-foreground' : ''}`}>{t('swipe.agree')}</span>
                  </div>
                </>
              )}
              <div className="mt-1 flex h-8 items-center justify-center gap-2 text-xs text-muted-foreground">
                {!hasOwn && !readOnly && (
                  <button type="button" onClick={() => onComposer(true)} className="flex items-center gap-1 rounded-full px-3 py-1 text-primary"><PenLine size={13} />{t('swipe.writeOwn')}</button>
                )}
                {unsent && <button type="button" onClick={() => void commit(value)} className="rounded-full bg-primary px-3 py-1 text-primary-foreground">{t('swipe.send')}</button>}
                {opinion && <button type="button" onClick={() => void skip()} disabled={locked} className="flex items-center gap-1 rounded-full px-3 py-1 hover:text-foreground"><SkipForward size={13} />{t('swipe.skip')}</button>}
              </div>
            </>
          )}
        </div>
        <span className="sr-only" role="status">{flying ? t('swipe.saving') : ''}</span>
      </motion.section>
      {opinion && (
        <ReportDialog
          open={report}
          onOpenChange={(open) => { setReport(open); if (!open) onReportClosed(); }}
          contentId={opinion.id} contentType="Opinion" contentPreview={opinion.text}
        />
      )}
    </motion.div>
  );
}
