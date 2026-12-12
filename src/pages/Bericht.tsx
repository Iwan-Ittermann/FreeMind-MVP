import { useEffect, useState } from "react";
import { SiteShell } from "@/components/landing/SiteShell";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type Report = {
  id: string;
  report_date: string;
  title: string;
  body_md: string;
  stats: Record<string, number> | null;
};

const STAT_KEYS = ["opinionsNew", "chatsNew", "messagesNew", "ratingsNew"];

function fmtDate(iso: string, locale: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function Stats({ stats }: { stats: Record<string, number> | null }) {
  const { t } = useTranslation();
  if (!stats) return null;
  const items = STAT_KEYS.filter((k) => typeof stats[k] === "number");
  if (items.length === 0) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, margin: "0 0 16px" }}>
      {items.map((k) => (
        <div key={k}>
          <span style={{ fontWeight: 800, fontSize: 18 }}>{stats[k]}</span>{" "}
          <span style={{ fontSize: 12, opacity: 0.7 }}>{t(`dailyReport.stats.${k}`)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Bericht() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith("de") ? "de-DE" : "en-GB";
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = t("dailyReport.docTitle");
    (async () => {
      const { data } = await supabase
        .from("daily_reports")
        .select("id, report_date, title, body_md, stats")
        .order("report_date", { ascending: false });
      setReports((data ?? []) as unknown as Report[]);
      setLoading(false);
    })();
  }, []);

  const [latest, ...older] = reports;

  return (
    <SiteShell>
      <div style={{ maxWidth: 720, margin: "0 auto", color: "#0f1b3d" }}>
        <Link to="/" style={{ fontSize: 13, color: "#0f1b3d", textDecoration: "none", opacity: 0.7 }}>
          ← {t("faq.back")}
        </Link>
        <h1 className="font-display font-black uppercase tracking-tighter leading-[0.9] text-4xl sm:text-5xl" style={{ margin: "16px 0 12px" }}>{t("dailyReport.title")}</h1>
        <p style={{ margin: "0 0 32px", opacity: 0.75 }}>
          {t("dailyReport.subtitle")} {t("dailyReport.germanOnly")}
        </p>

        {loading ? (
          <p style={{ opacity: 0.6 }}>{t("dailyReport.loading")}</p>
        ) : reports.length === 0 ? (
          <p style={{ opacity: 0.6 }}>{t("dailyReport.empty")}</p>
        ) : (
          <>
            <article style={{ marginBottom: 32 }}>
              <h2 style={{ fontSize: 22, margin: "0 0 4px" }}>{latest.title}</h2>
              <p style={{ fontSize: 12, opacity: 0.6, margin: "0 0 12px" }}>{fmtDate(latest.report_date, locale)}</p>
              <Stats stats={latest.stats} />
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.65, opacity: 0.9 }}>{latest.body_md}</div>
            </article>

            {older.length > 0 && (
              <>
                <h3 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.6, margin: "0 0 8px" }}>
                  {t("dailyReport.older")}
                </h3>
                <Accordion type="multiple" className="w-full">
                  {older.map((r) => (
                    <AccordionItem key={r.id} value={r.id} className="border-b border-[#0f1b3d]/20">
                      <AccordionTrigger className="text-left text-base font-medium text-[#0f1b3d] hover:no-underline">
                        {r.title}
                      </AccordionTrigger>
                      <AccordionContent className="text-[#0f1b3d]/80 leading-relaxed">
                        <Stats stats={r.stats} />
                        <div style={{ whiteSpace: "pre-wrap" }}>{r.body_md}</div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}
