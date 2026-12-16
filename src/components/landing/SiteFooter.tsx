import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FooterContactForm } from "./FooterContactForm";
import { ContactAddress } from "./ContactAddress";

export function SiteFooter({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const sep = <span aria-hidden="true" className="text-muted-foreground">/</span>;
  return (
    <footer className={`w-full px-5 sm:px-8 md:px-12 py-5 ${className}`}>
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-3 sm:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3">
          <FooterContactForm />
          <ContactAddress compact />
        </div>
      <div className="flex shrink-0 items-center gap-x-2 whitespace-nowrap text-[10px] font-bold uppercase tracking-wide sm:ml-auto">
        <Link to="/" className="hover:text-alert">freemind</Link>
        {sep}
        <Link to="/legal" className="hover:text-alert">{t("start.footer.imprint")}</Link>
        {sep}
        <Link to="/faq" className="hover:text-alert">{t("start.footer.questions")}</Link>
        {sep}
        <Link to="/sogehts" className="hover:text-alert">{t("start.footer.how")}</Link>
      </div>
      </div>
    </footer>
  );
}
