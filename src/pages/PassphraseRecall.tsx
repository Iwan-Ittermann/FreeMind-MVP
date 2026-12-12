import { useEffect, useState } from "react";
import { SiteShell } from "@/components/landing/SiteShell";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useFeaturedEvent } from "@/hooks/useFeaturedEvent";
import { currentQuestionTarget } from "@/lib/landing/featured";
import { hasDevicePassphrase } from "@/lib/device-passphrase";

export default function PassphraseRecall() {
  const { t, i18n } = useTranslation();
  const { featured } = useFeaturedEvent();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");

  useEffect(() => {
    document.title = t("recall.docTitle");
    document.querySelector('meta[name="description"]')?.setAttribute("content", t("recall.description"));
  }, [t, i18n.language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().email().max(255).safeParse(email);
    if (!parsed.success) {
      toast.error(t("recall.invalidEmail"));
      return;
    }
    setStatus("loading");
    try {
      const { error } = await supabase.functions.invoke("passphrase-recall", {
        body: { email: parsed.data },
      });
      if (error) throw error;
      setStatus("sent");
    } catch {
      toast.error(t("recall.error"));
      setStatus("idle");
    }
  };

  const wayTitle = "text-sm font-bold uppercase tracking-wider";
  return (
    <SiteShell centered>
      <div className="w-full max-w-xl flex flex-col gap-8">
        <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-alert">
          {t("recall.eyebrow")}
        </p>
        <h1
          className="font-display font-black uppercase tracking-tighter leading-[0.9]"
          style={{ fontSize: "clamp(2rem, 6vw, 3.5rem)" }}
        >
          {t("recall.title")}
        </h1>
        <p className="text-lg sm:text-xl leading-snug">{t("recall.intro")}</p>

        <ol className="flex flex-col gap-6">
          <li className="space-y-1">
            <h2 className={wayTitle}>1 · {t("recall.way1Title")}</h2>
            <p className="text-base leading-snug">{t("recall.way1")}</p>
          </li>
          <li className="space-y-1">
            <h2 className={wayTitle}>2 · {t("recall.way2Title")}</h2>
            <p className="text-base leading-snug">{t("recall.way2")}</p>
          </li>
          <li className="space-y-3">
            <h2 className={wayTitle}>3 · {t("recall.way3Title")}</h2>
            <p className="text-base leading-snug">{t("recall.way3")}</p>
            {status === "sent" ? (
              <div className="border border-foreground/20 p-6 space-y-3">
                <p className="text-lg font-bold">{t("recall.sentTitle")}</p>
                <p className="text-base leading-snug">{t("recall.sent")}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                <label className="sr-only" htmlFor="recall-email">
                  {t("recall.emailLabel")}
                </label>
                <input
                  id="recall-email"
                  type="email"
                  value={email}
                  onChange={(ev) => setEmail(ev.target.value)}
                  placeholder={t("recall.emailPlaceholder")}
                  autoComplete="email"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={255}
                  className="min-w-0 flex-1 bg-transparent border border-foreground/30 px-4 py-4 text-base outline-none focus:border-alert"
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="bg-foreground text-background px-7 py-4 text-sm font-bold uppercase tracking-wider hover:bg-alert transition-colors disabled:opacity-60"
                >
                  {status === "loading" ? t("recall.sending") : t("recall.send")}
                </button>
              </form>
            )}
          </li>
        </ol>

        <p className="border-l-2 border-alert pl-4 text-base leading-snug">{t("recall.none")}</p>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link to="/" className="underline hover:text-alert">
            {t("start.back")}
          </Link>
          {featured && (
            <Link to={currentQuestionTarget(featured, hasDevicePassphrase())} className="underline hover:text-alert">
              {t("recall.toDiscussion")}
            </Link>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
