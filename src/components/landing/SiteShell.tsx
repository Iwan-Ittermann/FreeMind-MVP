import type { ReactNode } from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

/** Frame for public subpages: same palette, top bar and footer as the start page. */
export function SiteShell({ children, centered = false, languageSwitch = true }: { children: ReactNode; centered?: boolean; languageSwitch?: boolean }) {
  return (
    <div className="landing-theme site-theme min-h-screen flex flex-col bg-background text-foreground font-sans">
      <SiteHeader languageSwitch={languageSwitch} />
      <main className={`flex-1 w-full px-5 sm:px-8 md:px-12 pt-24 pb-16 ${centered ? "flex items-center justify-center" : ""}`}>
        {children}
      </main>
      <SiteFooter className="border-t border-foreground/15" />
    </div>
  );
}
