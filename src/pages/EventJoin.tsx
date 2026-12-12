import { useParams, useNavigate } from "react-router-dom";
import { SiteShell } from "@/components/landing/SiteShell";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { EventAuthForm } from "@/components/EventAuthForm";
import { useAllEvents } from "@/hooks/useAllEvents";

/**
 * Neutral shared join page for dashboard-created events (/:slug/join).
 * Not a landing page: hand-built landing pages link here or embed EventAuthForm.
 */
export default function EventJoin() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: events, isLoading } = useAllEvents();
  const ev = events?.find((e) => e.slug === slug && e.phase);

  return (
    <SiteShell centered>
      <div className="max-w-sm w-full bg-card border border-border rounded-lg p-5 space-y-2 min-w-0">
        {isLoading ? (
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mx-auto" />
        ) : !ev ? (
          <p className="text-foreground">{t("eventJoin.unknownEvent")}</p>
        ) : (
          <>
            <h1 className="text-lg font-semibold text-foreground break-words">{ev.title}</h1>
            <EventAuthForm eventSlug={slug} onSuccess={() => navigate(`/${slug}`)} />
          </>
        )}
      </div>
    </SiteShell>
  );
}
