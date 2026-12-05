import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Copy, RefreshCw, AlertCircle, Check, Download, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { generatePassphrase, isValidPassphrase } from "@/lib/passphrase";
import { useEventAuth } from "@/hooks/useEventAuth";
import type { PassphraseLoginResult } from "@/lib/passphrase-login";
import { ContactChannelStep } from "@/components/ContactChannelStep";

type AuthMode = "login" | "signup";

interface EventAuthFormProps {
  /** Event this form signs into; the account stays isolated from other events. */
  eventSlug: string;
  onSuccess?: () => void;
  compact?: boolean;
  /** When true, only existing passphrases can be used (no account creation). */
  loginOnly?: boolean;
  initialMode?: AuthMode;
}

/**
 * The login form every event page shares.
 * One passphrase for the person, one isolated account per event, and the
 * device keeps the passphrase so switching events needs no re-entry.
 */
export function EventAuthForm({
  eventSlug,
  onSuccess,
  compact = false,
  loginOnly = false,
  initialMode = loginOnly ? "login" : "signup",
}: EventAuthFormProps) {
  const { t } = useTranslation();
  const { user, loading, busy, devicePassphrase, login, loginFromDevice, signup, logoutEverywhere } =
    useEventAuth(eventSlug);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [passphrase, setPassphrase] = useState("");
  const [generatedPassphrase, setGeneratedPassphrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  /** After joining: passphrase shown, now offer an optional contact channel. */
  const [channelStepFor, setChannelStepFor] = useState<string | null>(null);

  useEffect(() => {
    if (!loginOnly && mode === "signup" && !generatedPassphrase) {
      setGeneratedPassphrase(generatePassphrase());
    }
  }, [mode, generatedPassphrase, loginOnly]);

  const showError = (reason?: PassphraseLoginResult["reason"]) => {
    if (reason === "invalid-format") setError(t("auth.invalidPassphraseFormat"));
    else if (reason === "no-device-passphrase") setError(t("auth.noDevicePassphrase"));
    else if (reason === "not-found") setError(t("auth.invalidPassphrase"));
    else setError(t("auth.unexpectedError"));
  };

  const handleGenerateNew = () => {
    setGeneratedPassphrase(generatePassphrase());
    setCopied(false);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedPassphrase);
    setCopied(true);
    toast.success(t("auth.passphraseCopied"));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const content = `${t("auth.downloadFileTitle")}\n==================\nPassphrase: ${generatedPassphrase}\nDownloaded: ${new Date().toLocaleString()}\n\n${t("auth.downloadFileWarning")}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `freemind-passphrase-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(t("auth.passphraseDownloaded"));
  };

  const handleContinueWithDevice = async () => {
    setError(null);
    const res = await loginFromDevice();
    if (res.ok) {
      toast.success(t("auth.welcomeBack"));
      onSuccess?.();
    } else {
      showError(res.reason);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const phraseToUse = mode === "signup" && !loginOnly ? generatedPassphrase : passphrase;
    if (!isValidPassphrase(phraseToUse)) {
      setError(t("auth.invalidPassphraseFormat"));
      return;
    }

    if (mode === "signup" && !loginOnly) {
      const res = await signup(phraseToUse);
      if (res.ok) {
        setChannelStepFor(res.passphrase);
      } else if (res.joinStatus === "closed") {
        setError(t("eventJoin.closed"));
      } else if (res.joinStatus === "rate_limited") {
        setError(t("eventJoin.rateLimited"));
      } else {
        showError(res.reason);
      }
      return;
    }

    const res = await login(phraseToUse);
    if (res.ok) {
      toast.success(t("auth.welcomeBack"));
      onSuccess?.();
    } else {
      showError(res.reason);
    }
  };

  if (channelStepFor) {
    return (
      <ContactChannelStep
        eventSlug={eventSlug}
        passphrase={channelStepFor}
        onDone={() => {
          setChannelStepFor(null);
          onSuccess?.();
        }}
      />
    );
  }

  if (!loading && user) {
    return (
      <div className={`space-y-2 ${compact ? "" : "mt-2"}`}>
        <p className="text-xs text-muted-foreground" role="status">
          {t("auth.signedInToEvent")}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => void logoutEverywhere()}
          className="w-full h-9 text-sm"
        >
          <LogOut className="w-3.5 h-3.5 mr-1.5" />
          {t("auth.logoutEverywhere")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={`space-y-3 ${compact ? "" : "mt-2"}`}>
      {!loginOnly && mode === "signup" ? (
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">{t("auth.yourSecretPassphrase")}</label>
          <p className="text-[10px] text-muted-foreground/70">{t("auth.passphraseHelp")}</p>
          <div className="flex gap-1.5">
            <div className="flex-1 bg-muted border border-border rounded-lg px-2 py-2 font-mono text-xs break-all">
              {generatedPassphrase}
            </div>
            <Button type="button" variant="outline" size="icon" onClick={handleCopy} className="h-9 w-9 shrink-0">
              {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            </Button>
            <Button type="button" variant="outline" size="icon" onClick={handleDownload} className="h-9 w-9 shrink-0">
              <Download className="w-3.5 h-3.5" />
            </Button>
            <Button type="button" variant="outline" size="icon" onClick={handleGenerateNew} className="h-9 w-9 shrink-0">
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">{t("auth.enterPassphrase")}</label>
          <Input
            type="text"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            className="font-mono text-sm h-9"
          />
          <p className="text-[10px] text-muted-foreground/70">{t("auth.passphraseFormat")}</p>
        </div>
      )}

      {error && (
        <div
          className="flex items-center gap-2 bg-destructive/10 border border-destructive/30 rounded-lg p-2 text-destructive text-xs"
          role="alert"
        >
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {error}
        </div>
      )}

      {mode === "login" && devicePassphrase && (
        <div className="space-y-1.5">
          <Button
            type="button"
            disabled={busy}
            onClick={() => void handleContinueWithDevice()}
            className="w-full h-9 text-sm"
          >
            {t("auth.continueWithDevicePassphrase")}
          </Button>
          <p className="text-[10px] text-muted-foreground/70" role="status">
            {t("auth.devicePassphraseRemembered")}
          </p>
        </div>
      )}

      <Button
        type="submit"
        disabled={busy}
        variant={mode === "login" && devicePassphrase ? "outline" : "default"}
        className="w-full h-9 text-sm"
      >
        {busy ? (
          <span className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-3.5 w-3.5 border-t-2 border-primary-foreground" />
            {mode === "signup" && !loginOnly ? t("auth.creatingAccount") : t("auth.loggingIn")}
          </span>
        ) : mode === "signup" && !loginOnly ? t("eventJoin.join") : t("common.logIn")}
      </Button>

      {!loginOnly && (
        <p className="text-center text-xs">
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setError(null);
            }}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            {mode === "signup" ? t("auth.alreadyHavePassphrase") : t("auth.dontHavePassphrase")}
          </button>
        </p>
      )}
    </form>
  );
}
