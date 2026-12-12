import { useTranslation } from "react-i18next";

type Lang = "de" | "en";

/** DE/EN toggle that remembers the choice on this device. */
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language?.startsWith("de") ? "de" : "en";
  const setLang = (next: Lang) => {
    i18n.changeLanguage(next);
    try { localStorage.setItem("freemind_lang", next); } catch { /* ignore */ }
  };
  return (
    <div role="group" aria-label={t("start.nav.language")} className="flex items-center border border-foreground/40 text-[10px] font-bold uppercase tracking-widest">
      {(["de", "en"] as Lang[]).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`px-2.5 py-1.5 transition-colors ${lang === code ? "bg-foreground text-background" : "text-foreground/70 hover:text-alert"}`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
