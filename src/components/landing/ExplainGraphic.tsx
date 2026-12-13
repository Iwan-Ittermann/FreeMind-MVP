import { Fragment, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import postShot from "@/assets/landing/explain-post.webp.asset.json";
import chatShot from "@/assets/landing/explain-chat.webp.asset.json";
import rateShot from "@/assets/landing/explain-rate.png.asset.json";
import { WEDIUM_PEOPLE } from "@/lib/wedium-people";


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

// The phone shows the app's own dark circle view, so its colours are fixed and not taken from the page theme.
const SCREEN = "#0E0720";
const FRAME = "#342A44";
const NODE_BG = "#1D1840";
const LILAC = "#C9BEEA";
const PAPER = "#FBF4FF";
const STAR = "#F7C63C";
const TAB = "#C24FD0";

// Geometry of the circle view (1020 × 1500), read off the original screen.
const C = { x: 510, y: 850 };
const RINGS = [55, 165, 295, 397, 463, 620];
const NODE_R = 42;
const RING_R = 340;
const INNER_R = 132;
const OTHERS: [number, number][] = [
  [483, 493], [302, 609], [376, 624], [385, 693], [532, 651], [583, 705], [415, 757], [568, 775],
  [673, 755], [740, 783], [261, 789], [172, 850], [418, 827], [367, 879], [494, 944], [661, 944],
  [261, 972], [277, 1042], [332, 1085], [407, 1086], [605, 1042], [716, 1093], [530, 1127],
];
const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (r: number, deg: number) => ({ x: C.x + r * Math.cos(rad(deg)), y: C.y + r * Math.sin(rad(deg)) });
const starPath = (r: number) => {
  const k = r * 0.24;
  return `M${C.x} ${C.y - r} L${C.x + k} ${C.y - k} L${C.x + r} ${C.y} L${C.x + k} ${C.y + k} L${C.x} ${C.y + r} L${C.x - k} ${C.y + k} L${C.x - r} ${C.y} L${C.x - k} ${C.y - k} Z`;
};

/** Scroll progress (0–1) at which each of the four stations begins. */
export const STATION_STARTS = [0, 0.16, 0.54, 0.86];
export const stationAt = (p: number) => STATION_STARTS.reduce((found, start, i) => (p >= start ? i : found), 0);

function Face({ index, ring = LILAC, width = 3 }: { index: number; ring?: string; width?: number }) {
  return (
    <>
      <circle r={NODE_R} fill={NODE_BG} stroke={ring} strokeWidth={width} />
      <image href={WEDIUM_PEOPLE[index % WEDIUM_PEOPLE.length]} x={-NODE_R + 6} y={-NODE_R + 6} width={(NODE_R - 6) * 2} height={(NODE_R - 6) * 2} />
    </>
  );
}

function PhoneCircle({ p, question, you, tabs }: { p: MotionValue<number>; question: string[]; you: string; tabs: string[] }) {
  // Station 2: the other person travels along the ring, away from you, and the arc grows with them.
  const partnerDeg = useTransform(p, [0.24, 0.52], [-15, -150], { clamp: true });
  const px = useTransform(partnerDeg, (d) => polar(RING_R, d).x);
  const py = useTransform(partnerDeg, (d) => polar(RING_R, d).y);
  const arc = useTransform(partnerDeg, (d) => {
    const a = polar(RING_R, -9), b = polar(RING_R, d + 9);
    return `M${a.x} ${a.y} A${RING_R} ${RING_R} 0 0 0 ${b.x} ${b.y}`;
  });
  const arcOpacity = useTransform(p, [0.2, 0.26, 0.6, 0.66, 0.86, 0.92], [0, 1, 1, 0.45, 0.45, 0]);
  // Station 3: you move along the line towards the star.
  const youR = useTransform(p, [0.6, 0.84], [RING_R, INNER_R], { clamp: true });
  const youX = useTransform(youR, (r) => C.x + r);
  const lineX = useTransform(youR, (r) => C.x + r - NODE_R - 8);
  const lineOpacity = useTransform(p, [0.54, 0.6, 0.86, 0.92], [0, 1, 1, 0]);
  // The crowd steps back while the two are explained and returns at the end.
  const crowd = useTransform(p, [0.14, 0.22, 0.86, 0.94], [1, 0.14, 0.14, 1]);
  const focus = useTransform(p, [0.14, 0.22], [0, 1]);

  return (
    <svg viewBox="0 0 1020 1500" className="block h-full w-auto max-w-full" aria-hidden="true">
      <defs>
        <clipPath id="explain-screen"><rect x="30" y="30" width="960" height="1440" rx="96" /></clipPath>
        <radialGradient id="explain-glow" cx="50%" cy="57%" r="60%">
          <stop offset="0" stopColor="#221a3c" /><stop offset="1" stopColor={SCREEN} />
        </radialGradient>
      </defs>
      <rect width="1020" height="1500" rx="124" fill={FRAME} />
      <g clipPath="url(#explain-screen)">
        <rect x="30" y="30" width="960" height="1440" fill="url(#explain-glow)" />
        {RINGS.map((r) => <circle key={r} cx={C.x} cy={C.y} r={r} fill="none" stroke={LILAC} strokeOpacity="0.16" strokeWidth="2" />)}
        <rect x="30" y="30" width="960" height="330" fill={SCREEN} />
        <line x1="30" x2="990" y1="150" y2="150" stroke={LILAC} strokeOpacity="0.14" strokeWidth="2" />
        <text x="78" y="106" fontSize="46" fill={PAPER} fontWeight="500" letterSpacing="-1.5">freemind</text>
        <g fill="none" stroke={LILAC} strokeWidth="4.5">
          <circle cx="750" cy="90" r="20" /><circle cx="834" cy="90" r="20" /><circle cx="918" cy="90" r="20" />
        </g>
        <text textAnchor="middle" fontSize="54" fontStyle="italic" fontFamily="Georgia, 'Times New Roman', serif" fill={PAPER}>
          {question.map((line, i) => <tspan key={line} x="510" y={question.length > 1 ? 232 + i * 76 : 270}>{line}</tspan>)}
        </text>

        <path d={starPath(48)} fill={STAR} />
        <motion.g style={{ opacity: crowd }}>
          {OTHERS.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><Face index={i} /></g>)}
        </motion.g>

        <motion.path d={arc} fill="none" stroke={PAPER} strokeWidth="6" strokeLinecap="round" style={{ opacity: arcOpacity }} />
        <motion.line x1={C.x + 52} y1={C.y} x2={lineX} y2={C.y} stroke={PAPER} strokeWidth="6" strokeLinecap="round" style={{ opacity: lineOpacity }} />
        <motion.g style={{ x: px, y: py }}><Face index={5} /></motion.g>
        <motion.g style={{ x: youX, y: C.y }}>
          <Face index={9} />
          <motion.circle r={NODE_R + 3} fill="none" stroke={STAR} strokeWidth="7" style={{ opacity: focus }} />
          <motion.text y={NODE_R + 50} textAnchor="middle" fontSize="38" fontWeight="800" fill={STAR} style={{ opacity: focus }}>{you}</motion.text>
        </motion.g>

        <rect x="30" y="1320" width="960" height="150" fill={SCREEN} />
        <line x1="30" x2="990" y1="1320" y2="1320" stroke={LILAC} strokeOpacity="0.14" strokeWidth="2" />
        {tabs.map((tab, i) => (
          <text key={tab} x={190 + i * 320} y="1412" textAnchor="middle" fontSize="32" fontWeight="700" letterSpacing="5" fill={i === 1 ? TAB : LILAC}>{tab.toUpperCase()}</text>
        ))}
        <rect x="462" y="1436" width="96" height="6" rx="3" fill={TAB} />
      </g>
    </svg>
  );
}

/**
 * The circle explained while scrolling: the phone stays in place and the four stations
 * (everyone, angle, distance to the centre, resolution) follow the scroll position in both directions.
 */
export function ExplainCircle({ scroller }: { scroller: RefObject<HTMLElement> }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, container: scroller, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  const [station, setStation] = useState(0);
  useMotionValueEvent(p, "change", (v) => setStation(stationAt(v)));
  const stations = t("start.how.stations", { returnObjects: true }) as { title: string; text: string }[];

  return (
    <section ref={ref} aria-label={t("start.how.altCircle")} className="relative h-[320svh] w-full border-b border-foreground/15">
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-5 pb-5 pt-20 sm:px-8 md:px-12">
        <div className="mx-auto grid h-full w-full max-w-5xl grid-cols-1 grid-rows-[minmax(0,1fr)_auto] items-center gap-5 md:grid-cols-2 md:grid-rows-1 md:gap-12">
          <div className="flex h-full min-h-0 items-center justify-center md:order-2 md:max-h-[760px]">
            <PhoneCircle p={p} you={t("start.how.you")}
              question={t("start.how.demoQuestion", { returnObjects: true }) as string[]}
              tabs={t("start.how.phoneTabs", { returnObjects: true }) as string[]} />
          </div>
          <div aria-live="polite" className="grid md:order-1">
            {stations.map((s, i) => (
              <div key={s.title} aria-hidden={station !== i} className={`col-start-1 row-start-1 flex flex-col gap-2 transition-opacity duration-300 ${station === i ? "opacity-100" : "opacity-0"}`}>
                <p className="flex items-center gap-3 text-sm font-bold uppercase tracking-wider text-alert">
                  <span aria-hidden="true" className="flex gap-1.5">
                    {stations.map((_, j) => <span key={j} className={`h-1.5 w-6 rounded-full ${j <= i ? "bg-alert" : "bg-foreground/20"}`} />)}
                  </span>
                </p>
                <p className="text-xl font-bold leading-tight sm:text-2xl md:text-4xl">{s.title}</p>
                <p className="text-base leading-snug sm:text-lg md:text-xl">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
