import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Sparkle } from "lucide-react";
import postShot from "@/assets/landing/explain-post.webp.asset.json";
import chatShot from "@/assets/landing/explain-chat.webp.asset.json";
import rateShot from "@/assets/landing/explain-rate.png.asset.json";
import circleShot from "@/assets/landing/explain-circle.png.asset.json";

const labelClass = "text-base sm:text-lg font-bold leading-snug";
const dot = <span aria-hidden="true" className="mt-1.5 inline-block h-3 w-3 shrink-0 rounded-full bg-accent-warm ring-2 ring-foreground/20" />;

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

/** The circle on a phone with what its angle and its centre mean. */
export function ExplainCircle() {
  const { t } = useTranslation();
  return (
    <figure className="mx-auto grid w-full max-w-3xl grid-cols-1 items-center gap-6 md:grid-cols-[1fr_minmax(0,260px)_1fr] md:gap-4">
      <figcaption className="order-1 md:col-span-3 flex items-center justify-center gap-2 text-center text-lg sm:text-xl font-bold">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-warm"><Sparkle aria-hidden="true" className="h-4 w-4" /></span>
        {t("start.how.centre")}
      </figcaption>
      <p className={`${labelClass} order-3 md:order-2 flex gap-2 md:justify-end md:self-start md:pt-[30%] md:text-right`}>
        <span className="md:hidden">{dot}</span>{t("start.how.angle")}
      </p>
      <img src={circleShot.url} alt={t("start.how.altCircle")} width={1020} height={1920} className="order-2 md:order-3 mx-auto h-auto w-full max-w-[260px] drop-shadow-2xl" />
      <p className={`${labelClass} order-4 flex gap-2 md:self-start md:pt-[100%]`}>
        <span className="md:hidden">{dot}</span>{t("start.how.formula")}
      </p>
    </figure>
  );
}
