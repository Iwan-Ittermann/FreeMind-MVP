import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { useFeaturedEvent } from "@/hooks/useFeaturedEvent";
import { currentQuestionTarget } from "@/lib/landing/featured";
import { hasDevicePassphrase } from "@/lib/device-passphrase";
import graphShot from "@/assets/sogehts-graph.png.asset.json";
import diffShot from "@/assets/sogehts-scale-diff.png.asset.json";
import undShot from "@/assets/sogehts-scale-understanding.png.asset.json";

const panelClass =
  "snap-start min-h-screen w-full flex items-center justify-center px-5 sm:px-8 md:px-12 py-16 sm:py-20 md:py-24 border-b border-foreground/15";
const panelInner = "w-full max-w-5xl";
const eyebrowClass =
  "text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-alert";
const displayClass = "font-display font-black uppercase tracking-tighter leading-[0.9]";
const bodyProseClass = "text-lg sm:text-xl md:text-2xl leading-snug space-y-5 max-w-3xl";

function Shot({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure className="w-full">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="w-full max-w-2xl border border-foreground bg-background"
      />
      {caption && (
        <figcaption className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export default function Sogehts() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("de") ? "de" : "en";
  const { featured } = useFeaturedEvent();
  // The four steps and the circle rules are the start page's own texts, so both pages cannot drift apart.
  const steps = t("start.how.steps", { returnObjects: true }) as string[];
  const shots = [null, { src: diffShot.url, alt: t("howto.altDiff"), caption: t("howto.captionDiff") }, null, { src: undShot.url, alt: t("howto.altUnderstanding"), caption: t("howto.captionUnderstanding") }];

  useEffect(() => {
    document.title = t("howto.docTitle");
    document.querySelector('meta[name="description"]')?.setAttribute("content", t("howto.description"));
  }, [t, lang]);

  return (
    <main
      lang={lang}
      className="landing-theme h-screen overflow-y-auto snap-y snap-proximity bg-background text-foreground font-sans"
    >
      <SiteHeader />
      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col items-start gap-8`}>
          <p className={eyebrowClass}>{t("howto.eyebrow")}</p>
          <h1 className={`${displayClass} text-left`} style={{ fontSize: "clamp(2.25rem, 6.5vw, 5rem)" }}>
            {t("howto.title")}
          </h1>
          <div className="text-xl sm:text-2xl md:text-3xl font-bold leading-tight space-y-2">
            <p>{t("howto.lead1")}</p>
            <p>
              {t("howto.lead2a")} <span className="text-alert">{t("howto.lead2b")}</span>
            </p>
          </div>
        </div>
      </section>

      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-8`}>
          <p className={eyebrowClass}>{t("howto.circle")}</p>
          <Shot src={graphShot.url} alt={t("howto.altCircle")} />
          <div className={bodyProseClass}>
            <p>{t("start.how.graph1")}</p>
          </div>
        </div>
      </section>

      {steps.map((step, i) => (
        <section key={step} className={panelClass}>
          <div className={`${panelInner} flex flex-col gap-8`}>
            <p className={eyebrowClass}>{t("howto.step", { n: i + 1 })}</p>
            <h2 className={displayClass} style={{ fontSize: "clamp(1.75rem, 5.5vw, 4rem)" }}>
              {step}
            </h2>
            {shots[i] && <Shot {...shots[i]} />}
          </div>
        </section>
      ))}

      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-8`}>
          <p className={eyebrowClass}>{t("howto.rules")}</p>
          <ul className="text-xl sm:text-2xl md:text-3xl font-bold leading-tight space-y-4">
            <li>{t("start.how.centre")}</li>
            <li>{t("start.how.angle")}</li>
            <li className="text-alert">{t("start.how.formula")}</li>
          </ul>
          <div className={bodyProseClass}>
            <p>{t("start.how.graph2")}</p>
          </div>
        </div>
      </section>

      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-8`}>
          <p className={eyebrowClass}>{t("start.how.example")}</p>
          <div className="font-hand text-2xl sm:text-3xl md:text-4xl leading-relaxed space-y-3">
            <p>{t("howto.exampleDiff")}</p>
            <p>{t("howto.exampleUnderstood")}</p>
            <p className="pt-2 border-t-2 border-foreground/70 inline-block">
              {t("howto.exampleResult")} <span className="text-alert">50</span>
            </p>
          </div>
        </div>
      </section>

      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-8`}>
          <p className={eyebrowClass}>{t("howto.endEyebrow")}</p>
          <h2 className={displayClass} style={{ fontSize: "clamp(1.75rem, 5vw, 3.5rem)" }}>
            {t("howto.endTitle")}
          </h2>
          <div className={bodyProseClass}>
            <p>{t("howto.end1")}</p>
            <p>{t("howto.end2")}</p>
          </div>
          <Link
            to={currentQuestionTarget(featured, hasDevicePassphrase())}
            className="inline-block self-start border-b-2 border-foreground pb-1 text-sm font-bold uppercase tracking-wider hover:text-alert hover:border-alert transition-colors"
          >
            {t("howto.cta")}
          </Link>
        </div>
      </section>

      <SiteFooter className="snap-start" />
    </main>
  );
}
