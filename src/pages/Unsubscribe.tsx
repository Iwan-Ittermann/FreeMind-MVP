import { useEffect, useState } from "react";
import { SiteShell } from "@/components/landing/SiteShell";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";

type State = "loading" | "valid" | "invalid" | "already" | "confirming" | "done" | "error";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export default function Unsubscribe() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    document.title = t("unsubscribe.docTitle");
  }, [t]);

  useEffect(() => {
    if (!token) {
      setState("invalid");
      return;
    }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_KEY } },
        );
        const data = await res.json();
        if (data.valid) setState("valid");
        else if (data.reason === "already_unsubscribed") setState("already");
        else setState("invalid");
      } catch {
        setState("error");
      }
    })();
  }, [token]);

  const confirm = async () => {
    setState("confirming");
    const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", {
      body: { token },
    });
    if (error || !data?.success) setState("error");
    else setState("done");
  };

  return (
    <SiteShell centered>
      <div className="max-w-md w-full space-y-6 text-center">
        <h1 className="font-display font-black uppercase tracking-tighter leading-[0.9] text-4xl sm:text-5xl">{t("unsubscribe.title")}</h1>
        {state === "loading" && <p className="text-muted-foreground">{t("unsubscribe.loading")}</p>}
        {state === "invalid" && (
          <p className="text-muted-foreground">{t("unsubscribe.invalid")}</p>
        )}
        {state === "already" && (
          <p className="text-muted-foreground">{t("unsubscribe.already")}</p>
        )}
        {state === "valid" && (
          <>
            <p className="text-muted-foreground">
              {t("unsubscribe.prompt")}
            </p>
            <button
              onClick={confirm}
              className="px-6 py-3 bg-foreground text-background text-sm font-bold uppercase tracking-wider"
            >
              {t("unsubscribe.confirm")}
            </button>
          </>
        )}
        {state === "confirming" && <p className="text-muted-foreground">{t("unsubscribe.confirming")}</p>}
        {state === "done" && <p>{t("unsubscribe.done")}</p>}
        {state === "error" && (
          <p className="text-destructive">{t("unsubscribe.error")}</p>
        )}
      </div>
    </SiteShell>
  );
}
