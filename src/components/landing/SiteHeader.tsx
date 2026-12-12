import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, X } from "lucide-react";
import { LanguageSwitch } from "./LanguageSwitch";

export const START_SECTIONS = ["idea", "how", "join", "uses", "about", "archive"] as const;

/**
 * Slim top bar shared by the start page and the public subpages.
 * With `sections` it links to the start page's anchors; without, only home and language.
 */
export function SiteHeader({ sections = false, languageSwitch = true }: { sections?: boolean; languageSwitch?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const linkClass = "text-[11px] font-bold uppercase tracking-widest hover:text-alert transition-colors";
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-foreground/15 bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        {sections ? (
          <a href="#top" className="font-display text-xl font-black uppercase tracking-tight">freemind</a>
        ) : (
          <Link to="/" className="font-display text-xl font-black uppercase tracking-tight" aria-label={t("start.back")}>freemind</Link>
        )}
        {sections && (
          <nav aria-label={t("start.nav.sections")} className="hidden lg:flex items-center gap-6">
            {START_SECTIONS.map((id) => (
              <a key={id} href={`#${id}`} className={linkClass}>{t(`start.nav.${id}`)}</a>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2 sm:gap-3">
          {sections && (
            <a href="#join" className="bg-foreground text-background px-3 sm:px-4 py-2 text-[11px] font-bold uppercase tracking-widest hover:bg-alert transition-colors">
              {t("start.nav.cta")}
            </a>
          )}
          {languageSwitch && <LanguageSwitch />}
          {sections && (
            <button
              type="button"
              className="lg:hidden flex h-9 w-9 items-center justify-center border border-foreground/40"
              aria-expanded={open}
              aria-controls="start-menu"
              aria-label={t("start.nav.menu")}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>
      {sections && open && (
        <nav id="start-menu" aria-label={t("start.nav.sections")} className="lg:hidden border-t border-foreground/15 bg-background px-4 py-3">
          <ul className="flex flex-col">
            {START_SECTIONS.map((id) => (
              <li key={id}>
                <a href={`#${id}`} onClick={() => setOpen(false)} className={`${linkClass} block py-3`}>{t(`start.nav.${id}`)}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
