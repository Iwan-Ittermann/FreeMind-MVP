import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, Send, MessageCircle, X, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addContactChannel, LIVE_CHANNEL_KINDS, type ChannelKind } from "@/lib/event-join";

interface Props {
  eventSlug: string;
  passphrase: string;
  onDone: () => void;
}

const OPTIONS: { kind: ChannelKind; icon: typeof Mail }[] = [
  { kind: "email", icon: Mail },
  { kind: "telegram", icon: Send },
  { kind: "whatsapp", icon: MessageCircle },
];

/**
 * Optional contact after joining: login stays the passphrase; a channel only
 * delivers the passphrase, a one-click link and later reminders.
 */
export function ContactChannelStep({ eventSlug, passphrase, onDone }: Props) {
  const { t, i18n } = useTranslation();
  const [kind, setKind] = useState<ChannelKind | null>(null);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<"idle" | "sent" | "confirmed" | "error" | "invalid">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kind) return;
    setBusy(true);
    const status = await addContactChannel(eventSlug, passphrase, kind, address, i18n.language?.startsWith("en") ? "en" : "de");
    setBusy(false);
    if (status === "confirm_sent") setState("sent");
    else if (status === "already_confirmed") setState("confirmed");
    else if (status === "invalid_address") setState("invalid");
    else setState("error");
  };

  if (state === "sent" || state === "confirmed") {
    return (
      <div className="space-y-3" role="status">
        <p className="flex items-start gap-2 text-sm text-foreground">
          <Check className="w-4 h-4 mt-0.5 text-primary shrink-0" />
          {state === "sent" ? t("eventJoin.confirmSent") : t("eventJoin.accessSent")}
        </p>
        <Button className="w-full h-9 text-sm" onClick={onDone}>{t("eventJoin.toDiscussion")}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground" role="status">
        {t("eventJoin.joined")} <span className="font-mono text-foreground break-all">{passphrase}</span>
      </p>
      <p className="text-sm font-medium text-foreground">{t("eventJoin.howToReach")}</p>
      <p className="text-[11px] text-muted-foreground/80">{t("eventJoin.loginVsContact")}</p>
      <div className="grid gap-1.5">
        {OPTIONS.map(({ kind: k, icon: Icon }) => {
          const live = LIVE_CHANNEL_KINDS.includes(k);
          return (
            <Button
              key={k}
              type="button"
              variant={kind === k ? "default" : "outline"}
              disabled={!live}
              onClick={() => { setKind(k); setState("idle"); }}
              className="h-auto min-h-9 justify-start text-sm whitespace-normal text-left py-2"
            >
              <Icon className="w-4 h-4 mr-2 shrink-0" />
              <span className="min-w-0">
                {t(`eventJoin.kind.${k}`)}
                {!live && <span className="text-muted-foreground"> · {t("eventJoin.soon")}</span>}
                {k === "whatsapp" && <span className="block text-[10px] text-muted-foreground">{t("eventJoin.whatsappHint")}</span>}
              </span>
            </Button>
          );
        })}
        <Button type="button" variant="ghost" onClick={onDone} className="h-9 justify-start text-sm">
          <X className="w-4 h-4 mr-2" />
          {t("eventJoin.none")}
        </Button>
      </div>

      {kind === "email" && (
        <form onSubmit={submit} className="space-y-2">
          <Input
            type="email"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t("eventJoin.emailPlaceholder")}
            aria-label={t("eventJoin.kind.email")}
            className="h-9 text-sm"
          />
          <p className="text-[10px] text-muted-foreground/70">{t("eventJoin.emailPrivacy")}</p>
          {(state === "error" || state === "invalid") && (
            <p className="flex items-center gap-2 text-xs text-destructive" role="alert">
              <AlertCircle className="w-3.5 h-3.5" />
              {state === "invalid" ? t("eventJoin.invalidEmail") : t("auth.unexpectedError")}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full h-9 text-sm">{t("eventJoin.sendConfirm")}</Button>
        </form>
      )}
    </div>
  );
}
