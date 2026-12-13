import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { EventSimulationEmbed } from "@/components/EventSimulationEmbed";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { ExplainCircle, ExplainSteps } from "@/components/landing/ExplainGraphic";
import { QuestionVote } from "@/components/landing/QuestionVote";
import { CONTACT_HREF, bodyProseClass, displayClass, eyebrowClass, panelClass, panelInner, primaryButtonClass } from "@/components/landing/styles";
import { eventQuestion, useFeaturedEvent } from "@/hooks/useFeaturedEvent";
import { archivedEvents, joinTarget } from "@/lib/landing/featured";
import { hasDevicePassphrase } from "@/lib/device-passphrase";
import { trackEvent } from "@/lib/analytics";

const h2Size = { fontSize: "clamp(2rem, 6vw, 4.5rem)" };
const linkClass = "inline-flex items-center gap-2 border-b-2 border-foreground pb-1 text-sm font-bold uppercase tracking-wider hover:text-alert hover:border-alert transition-colors";

/** Start page: idea, how it works, current question with vote on the next one, uses, archive. */
export default function Landing() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("de") ? "de" : "en";
  const { featured, featuredSlug, events, texts } = useFeaturedEvent();
  const returning = hasDevicePassphrase();
  const archive = archivedEvents(events, new Date().toISOString().slice(0, 10), featuredSlug);
  const steps = t("start.how.steps", { returnObjects: true }) as string[];

  useEffect(() => {
    document.title = t("start.title");
    document.querySelector('meta[name="description"]')?.setAttribute("content", t("start.description"));
  }, [t, lang]);

  return (
    <main id="top" lang={lang} className="landing-theme h-screen overflow-y-auto snap-y snap-proximity scroll-smooth motion-reduce:scroll-auto bg-background text-foreground font-sans relative">
      <SiteHeader sections />

      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col items-start gap-10`}>
          <h1 className={displayClass} style={{ fontSize: "clamp(2.25rem, 6.5vw, 5rem)" }}>{t("start.hero.title")}</h1>
          <div className="w-16 h-[3px] bg-alert" />
          <div className={bodyProseClass}>
            <p>{t("start.hero.p1")}</p>
            <p className="font-bold">{t("start.hero.p2")}</p>
          </div>
        </div>
      </section>

      <section id="idea" className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-10`}>
          <p className={eyebrowClass}>{t("start.idea.eyebrow")}</p>
          <p className="max-w-3xl text-xl sm:text-2xl md:text-3xl leading-snug">{t("start.idea.p1")}</p>
          <p className={`${displayClass} text-alert`} style={h2Size}>{t("start.idea.p2")}</p>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2 font-display text-2xl sm:text-4xl font-black uppercase tracking-tight">
            <span className="text-muted-foreground line-through decoration-2">{t("start.idea.attention")}</span>
            <ArrowRight aria-hidden="true" className="h-6 w-6 sm:h-8 sm:w-8 text-alert" />
            <span>{t("start.idea.understanding")}</span>
          </p>
        </div>
      </section>

      <section id="how" className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-12`}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col gap-8">
              <h2 className={displayClass} style={h2Size}>{t("start.how.title")}</h2>
              <p className="text-xl sm:text-2xl font-bold">{t("start.how.intro")}</p>
              <ol className="space-y-4 text-lg sm:text-xl leading-snug">
                {steps.map((step, i) => (
                  <li key={step} className="flex gap-4">
                    <span aria-hidden="true" className="font-display text-2xl font-black leading-none text-alert">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <ExplainSteps />
          </div>
        </div>
      </section>

      <section className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-10`}>
          <ExplainCircle />
          <div className={`${bodyProseClass} mx-auto`}>
            <p>{t("start.how.graph1")}</p>
            <p className="font-bold">{t("start.how.graph2")}</p>
          </div>
        </div>
      </section>

      <section id="simulation" className="simulation-section snap-start min-h-[100svh] w-full flex items-center justify-center px-5 sm:px-8 md:px-12 pt-24 pb-12 border-b border-foreground/15">
        <div className={`${panelInner} flex flex-col gap-6`}>
          <p className={eyebrowClass}>{t("start.how.example")}</p>
          <EventSimulationEmbed compact />
        </div>
      </section>

      <section id="join" className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-16`}>
          <div className="flex flex-col items-start gap-8">
            <h2 className={displayClass} style={h2Size}>{t("start.join.title")}</h2>
            {featured ? (
              <>
                <div className="space-y-3">
                  <p className={eyebrowClass}>{t("start.join.label")}</p>
                  <p className="max-w-4xl text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">{eventQuestion(featured, texts, lang)}</p>
                </div>
                <p className="max-w-2xl text-lg sm:text-xl leading-snug">{t("start.join.text")}</p>
                <Link
                  to={joinTarget(featured, returning)}
                  onClick={() => trackEvent("start_join_clicked", { event: featured.slug, returning })}
                  className={primaryButtonClass}
                >
                  {t(returning ? "start.join.buttonReturning" : "start.join.button")}
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </>
            ) : (
              <p className="text-2xl sm:text-3xl font-bold leading-tight">{t("start.join.none")}</p>
            )}
          </div>
          <QuestionVote />
        </div>
      </section>

      <section id="uses" className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-12`}>
          <h2 className={displayClass} style={h2Size}>{t("start.uses.title")}</h2>
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
            {(["cities", "orgs"] as const).map((key) => (
              <div key={key} className="flex flex-col items-start gap-4 border-t-2 border-foreground pt-5">
                <h3 className="text-xl sm:text-2xl font-bold">{t(`start.uses.${key}Title`)}</h3>
                <p className="text-lg leading-snug">{t(`start.uses.${key}`)}</p>
                <a href={CONTACT_HREF} className={linkClass}>{t("start.uses.contact")}</a>
              </div>
            ))}
          </div>
          <div className="max-w-3xl space-y-2 border-t border-foreground/30 pt-5">
            <h3 className="text-lg font-bold">{t("start.uses.openTitle")}</h3>
            <p className="text-lg leading-snug">{t("start.uses.open")}</p>
          </div>
        </div>
      </section>

      <section id="about" className={panelClass}>
        <div className={`${panelInner} flex flex-col gap-8`}>
          <h2 className={displayClass} style={h2Size}>{t("start.about.title")}</h2>
          <p className="max-w-3xl text-xl sm:text-2xl md:text-3xl leading-snug">{t("start.about.text")}</p>
        </div>
      </section>

      <section id="archive" className="snap-start w-full px-5 sm:px-8 md:px-12 pt-24 pb-16 border-b border-foreground/15">
        <div className={`${panelInner} mx-auto flex flex-col gap-8`}>
          <div className="space-y-2">
            <h2 className={displayClass} style={h2Size}>{t("start.archive.title")}</h2>
            <p className="text-lg sm:text-xl">{t("start.archive.intro")}</p>
          </div>
          {archive.length === 0 ? (
            <p className="text-muted-foreground">{t("start.archive.empty")}</p>
          ) : (
            <ul className="divide-y divide-foreground/20 border-y border-foreground/20">
              {archive.map((ev) => (
                <li key={ev.slug} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xl sm:text-2xl font-bold leading-snug break-words">{eventQuestion(ev, texts, lang)}</p>
                    {(ev.timeline.startsAt || ev.timeline.endsAt) && (
                      <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                        {[ev.timeline.startsAt, ev.timeline.endsAt].filter(Boolean).map((d) => new Date(d!).toLocaleDateString(lang === "de" ? "de-DE" : "en-GB")).join(" – ")}
                      </p>
                    )}
                  </div>
                  <Link to={ev.routes.discussion} className={`${linkClass} shrink-0 self-start sm:self-auto`}>
                    {t("start.archive.read")} <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <SiteFooter className="snap-start" />
    </main>
  );
}
