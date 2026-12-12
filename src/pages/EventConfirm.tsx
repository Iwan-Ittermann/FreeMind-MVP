import { useEffect, useState } from "react";
import { SiteShell } from "@/components/landing/SiteShell";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { confirmContactChannel } from "@/lib/event-join";
import { loginWithPassphrase } from "@/lib/passphrase-login";

/**
 * Shared confirmation page for dashboard-created events.
 * ?c=<token> confirms a contact channel (then the access mail goes out);
 * ?p=<passphrase> is the one-click login from that mail. Both are stripped.
 */
export default function EventConfirm() {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [state, setState] = useState<"busy" | "confirmed" | "expired" | "invalid" | "loginFailed">("busy");

  useEffect(() => {
    const token = params.get("c");
    const phrase = params.get("p");
    window.history.replaceState(null, "", `/${slug}/confirm`);
    void (async () => {
      if (phrase) {
        const res = await loginWithPassphrase(phrase, slug);
        if (res.ok) navigate(`/${slug}`, { replace: true });
        else setState("loginFailed");
        return;
      }
      if (token) {
        const res = await confirmContactChannel(token);
        setState(res.status === "ok" ? "confirmed" : res.status === "expired" ? "expired" : "invalid");
        return;
      }
      setState("invalid");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SiteShell centered>
      <div className="max-w-md w-full text-center space-y-4 bg-card border border-border rounded-lg p-6">
        {state === "busy" ? (
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mx-auto" />
        ) : (
          <p className="text-foreground" role="status">{t(`eventJoin.confirmPage.${state}`)}</p>
        )}
        {state !== "busy" && (
          <Button asChild><Link to={`/${slug}`}>{t("eventJoin.toEvent")}</Link></Button>
        )}
      </div>
    </SiteShell>
  );
}
