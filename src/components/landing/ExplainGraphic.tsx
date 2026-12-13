import { Fragment, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Sparkle } from "lucide-react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion";
import postShot from "@/assets/landing/explain-post.webp.asset.json";
import chatShot from "@/assets/landing/explain-chat.webp.asset.json";
import rateShot from "@/assets/landing/explain-rate.png.asset.json";
import avatarYou from "@/assets/landing/explain-avatar-you.png.asset.json";
import avatarA from "@/assets/landing/explain-avatar-a.png.asset.json";
import avatarB from "@/assets/landing/explain-avatar-b.png.asset.json";


/** The three steps as screens, in the order people go through them. */
export function ExplainSteps() {
  const { t } = useTranslation();
  const shots = [
    { src: postShot.url, alt: t("start.how.altPost"), tag: t("start.how.tagPost") },
    { src: chatShot.url, alt: t("start.how.altChat"), tag: t("start.how.tagChat") },
    { src: rateShot.url, alt: t("start.how.altRate"), tag: t("start.how.tagRate") },
  ];
  return (
    <ol className="mx-auto grid w-full max-w-xl grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-x-2 sm:gap-x-4">
      {shots.map((s, i) => (
        <Fragment key={s.tag}>
          <li className="min-w-0">
            <figure className="flex flex-col items-center gap-3">
              <img src={s.src} alt={s.alt} width={400} height={512} className="h-auto w-full rounded-xl shadow-lg" />
              <figcaption className="flex items-center gap-2 text-sm sm:text-base font-bold">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-alert text-xs text-background">{i + 1}</span>
                {s.tag}
              </figcaption>
            </figure>
          </li>
          {i < shots.length - 1 && <li aria-hidden="true" className="pb-9"><ArrowRight className="h-4 w-4 text-alert sm:h-5 sm:w-5" /></li>}
        </Fragment>
      ))}
    </ol>
  );
}

const INK = "hsl(var(--foreground))";
const PAPER = "hsl(var(--background))";
const RING = "hsl(var(--foreground) / 0.18)";
const WARM = "hsl(var(--accent-warm))";
const HOT = "hsl(var(--alert))";
const STEP_MS = 9000;

/** The five rating icons, drawn around (0,0), from "agree fully" to "disagree fully". */
function RatingIcon({ level, colour }: { level: number; colour: string }) {
  const p = { fill: "none", stroke: colour, strokeWidth: 4.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (level === 0) return <path d="M-19 0 l8 8 l15 -17 M-3 8 l20 -17" {...p} />;
  if (level === 1) return <path d="M-14 0 l10 10 l19 -19" {...p} />;
  if (level === 2) return <path d="M-13 0 h26" {...p} />;
  if (level === 3) return <path d="M-11 -11 l22 22 M11 -11 l-22 22" {...p} />;
  return <><circle r="16" {...p} /><path d="M-7 -7 l14 14 M7 -7 l-14 14" {...p} /></>;
}

const star = (cx: number, cy: number, r: number) => {
  const k = r * 0.3;
  return `${cx},${cy - r} ${cx + k},${cy - k} ${cx + r},${cy} ${cx + k},${cy + k} ${cx},${cy + r} ${cx - k},${cy + k} ${cx - r},${cy} ${cx - k},${cy - k}`;
};

// Step 1 geometry, taken from the supplied graphic: centre (500,1000), outer ring 280.
const C = { x: 500, y: 1000 };
const SCALE = [
  { x: 152.6, y: 913.4, lx: 94.4, ly: 907.9 },
  { x: 294.7, y: 706.7, lx: 260.2, ly: 666.6 },
  { x: 500, y: 642, lx: 500, ly: 591 },
  { x: 720.4, y: 717.9, lx: 757.3, ly: 679.6 },
  { x: 854.5, y: 950.2, lx: 925.8, ly: 949.2 },
];
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Step 1: the more two people disagree, the wider the angle between them. */
function AngleStage({ still, you, fmt }: { still: boolean; you: string; fmt: (n: number) => string }) {
  const deg = useMotionValue(still ? 360 : 225);
  const [level, setLevel] = useState(still ? 4 : 1);
  const x = useTransform(deg, (d) => C.x + 280 * Math.cos(rad(d)));
  const y = useTransform(deg, (d) => C.y + 280 * Math.sin(rad(d)));
  const arc = useTransform(deg, (d) => (d - 180) / 180);
  useMotionValueEvent(deg, "change", (d) => setLevel(Math.round((d - 180) / 45)));
  useEffect(() => {
    if (still) return;
    const run = animate(deg, [225, 225, 270, 270, 315, 315, 360, 360], {
      duration: 8, times: [0, 0.14, 0.26, 0.4, 0.52, 0.66, 0.78, 1], ease: "easeInOut", repeat: Infinity, repeatDelay: 0.6,
    });
    return () => run.stop();
  }, [deg, still]);
  return (
    <svg viewBox="70 562 890 520" className="h-full w-full" aria-hidden="true">
      {[92.4, 184.8, 280].map((r) => (
        <path key={r} d={`M${C.x - r} ${C.y} A${r} ${r} 0 0 1 ${C.x + r} ${C.y}`} fill="none" stroke={RING} strokeWidth="2.5" strokeLinecap="round" />
      ))}
      <line x1={C.x} y1={C.y} x2={220} y2={C.y} stroke={INK} strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="6 7" />
      <motion.line x1={C.x} y1={C.y} x2={x} y2={y} stroke={INK} strokeOpacity="0.45" strokeWidth="2.5" strokeDasharray="6 7" />
      <motion.path d={`M${C.x - 150} ${C.y} A150 150 0 0 1 ${C.x + 150} ${C.y}`} fill="none" stroke={HOT} strokeWidth="12" strokeLinecap="round" style={{ pathLength: arc }} />
      <polygon points={star(C.x, C.y, 22)} fill={WARM} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {SCALE.map((s, i) => (
        <g key={i} opacity={i === level ? 1 : 0.35} style={{ transition: "opacity 0.3s" }}>
          <rect x={s.x - 43} y={s.y - 28} width="86" height="56" rx="28" fill={i === level ? HOT : INK} style={{ transition: "fill 0.3s" }} />
          <g transform={`translate(${s.x} ${s.y})`}><RatingIcon level={i} colour={PAPER} /></g>
          <text x={s.lx} y={s.ly} fontSize="28" fontWeight="800" fill={INK} textAnchor="middle">{fmt(i * 2.5)}</text>
        </g>
      ))}
      <motion.g style={{ x, y }}>
        <image href={avatarA.url} x="-30" y="-30" width="60" height="60" />
      </motion.g>
      <g transform={`translate(220 ${C.y})`}>
        <image href={avatarYou.url} x="-30" y="-30" width="60" height="60" />
        <circle r="33.5" fill="none" stroke={INK} strokeWidth="4" />
        <text y="68" fontSize="26" fontWeight="800" fill={INK} textAnchor="middle">{you}</text>
      </g>
    </svg>
  );
}

// Step 2: difference × "felt understood" = points; more points sit closer to the centre.
const UNDERSTOOD = 72;
const CASES = [
  { level: 1, diff: 2.5, reach: 1 },
  { level: 2, diff: 5, reach: 0.62 },
  { level: 4, diff: 10, reach: 0.33 },
];
const P = { x: 190, y: 252, r: 118, dir: rad(205) };

function PointsStage({ still, fmt, labels, cases }: {
  still: boolean; fmt: (n: number) => string;
  labels: { diff: string; understood: string; points: string; slider: string };
  cases: { a: string; b: string }[];
}) {
  const [i, setI] = useState(still ? 2 : 0);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setI((n) => (n + 1) % CASES.length), 2700);
    return () => clearInterval(id);
  }, [still]);
  const c = CASES[i];
  const nx = P.x + P.r * c.reach * Math.cos(P.dir);
  const ny = P.y + P.r * c.reach * Math.sin(P.dir);
  const knob = 196 + 220 * (UNDERSTOOD / 100);
  const small = { fontSize: 17, fontWeight: 700, fill: INK, fillOpacity: 0.7, textAnchor: "middle" as const };
  return (
    <svg viewBox="0 0 660 386" className="h-full w-full" aria-hidden="true">
      <rect x="20" y="8" width="100" height="64" rx="32" fill={INK} />
      <g transform="translate(70 40)"><RatingIcon level={c.level} colour={PAPER} /></g>
      <text x="70" y="100" {...small}>{labels.diff} {fmt(c.diff)}</text>
      <text x="148" y="54" fontSize="40" fontWeight="700" fill={INK} textAnchor="middle">×</text>
      <rect x="176" y="2" width="260" height="76" rx="18" fill={INK} />
      <text x="196" y="29" fontSize="15" fontWeight="700" fill={PAPER}>{labels.slider}</text>
      <line x1="196" y1="54" x2="416" y2="54" stroke={PAPER} strokeOpacity="0.3" strokeWidth="7" strokeLinecap="round" />
      <line x1="196" y1="54" x2={knob} y2="54" stroke={HOT} strokeWidth="7" strokeLinecap="round" />
      <circle cx={knob} cy="54" r="11" fill={HOT} stroke={PAPER} strokeWidth="2.5" />
      <text x="306" y="100" {...small}>{labels.understood} {UNDERSTOOD}</text>
      <text x="466" y="54" fontSize="40" fontWeight="700" fill={INK} textAnchor="middle">=</text>
      <rect x="496" y="8" width="144" height="64" rx="32" fill={HOT} />
      <motion.text key={i} x="568" y="53" fontSize="36" fontWeight="800" fill={INK} textAnchor="middle" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        {fmt(c.diff * UNDERSTOOD)}
      </motion.text>
      <text x="568" y="100" {...small}>{labels.points}</text>

      {[0.25, 0.5, 0.75, 1].map((f) => <circle key={f} cx={P.x} cy={P.y} r={P.r * f} fill="none" stroke={RING} strokeWidth="2.5" />)}
      <line x1={P.x} y1={P.y} x2={P.x + P.r * Math.cos(P.dir)} y2={P.y + P.r * Math.sin(P.dir)} stroke={INK} strokeOpacity="0.45" strokeWidth="2" strokeDasharray="5 6" />
      <polygon points={star(P.x, P.y, 17)} fill={WARM} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <motion.g initial={false} animate={{ x: nx, y: ny }} transition={{ duration: still ? 0 : 0.9, ease: "easeInOut" }}>
        <image href={avatarB.url} x="-24" y="-24" width="48" height="48" />
      </motion.g>

      <rect x="352" y="206" width="296" height="92" rx="18" fill={PAPER} stroke={RING} strokeWidth="2" />
      <text x="372" y="242" fontSize="18" fontWeight="600" fill={INK} fillOpacity="0.75">{cases[i]?.a}</text>
      <text x="372" y="276" fontSize="21" fontWeight="800" fill={INK}>{cases[i]?.b}</text>
    </svg>
  );
}

/** The circle explained in two animated steps: first the angle, then the distance to the centre. */
export function ExplainCircle() {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const still = !!useReducedMotion();
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || !inView || still) return;
    const id = setTimeout(() => setStep((s) => 1 - s), STEP_MS);
    return () => clearTimeout(id);
  }, [auto, inView, still, step]);

  const fmt = (n: number) => n.toLocaleString(i18n.language);
  const steps = [
    { tab: t("start.how.stepAngle"), title: t("start.how.angleTitle"), text: t("start.how.angleText") },
    { tab: t("start.how.stepCentre"), title: t("start.how.centreTitle"), text: t("start.how.centreText") },
  ];
  const cases = t("start.how.cases", { returnObjects: true }) as { a: string; b: string }[];

  return (
    <figure ref={ref} className="mx-auto grid w-full max-w-4xl grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-x-10">
      <figcaption className="md:col-span-2 flex items-center justify-center gap-2 text-center text-lg sm:text-xl font-bold">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-warm"><Sparkle aria-hidden="true" className="h-4 w-4" /></span>
        {t("start.how.centre")}
      </figcaption>
      <div role="img" aria-label={t("start.how.altCircle")} className="relative aspect-[890/520] w-full overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div key={step} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.45 }}>
            {inView || still ? (step === 0
              ? <AngleStage still={still} you={t("start.how.you")} fmt={fmt} />
              : <PointsStage still={still} fmt={fmt} cases={cases} labels={{ diff: t("start.how.lblDiff"), understood: t("start.how.lblUnderstood"), points: t("start.how.lblPoints"), slider: t("start.how.slider") }} />) : null}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          {steps.map((s, i) => (
            <button key={s.tab} type="button" aria-pressed={step === i} onClick={() => { setAuto(false); setStep(i); }}
              className={`flex min-h-11 items-center gap-2 rounded-full border-2 border-foreground px-4 text-sm sm:text-base font-bold transition-colors ${step === i ? "bg-foreground text-background" : "bg-transparent text-foreground"}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${step === i ? "bg-alert text-foreground" : "bg-foreground/15"}`}>{i + 1}</span>
              {s.tab}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="grid">
          {steps.map((s, i) => (
            <div key={s.tab} aria-hidden={step !== i} className={`col-start-1 row-start-1 flex flex-col gap-2 transition-opacity duration-300 ${step === i ? "opacity-100" : "pointer-events-none opacity-0"}`}>
              <p className="text-xl sm:text-2xl font-bold leading-tight">{s.title}</p>
              <p className="text-base sm:text-lg leading-snug">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
