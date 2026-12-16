import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FooterContactForm } from "./FooterContactForm";
import { ContactAddress } from "./ContactAddress";

export function SiteFooter({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const sep = <span aria-hidden="true" className="text-muted-foreground">/</span>;
  return (
    <footer className={`w-full px-5 sm:px-8 md:px-12 py-10 ${className}`}>
      <div className="mx-auto mb-6 flex w-full max-w-5xl flex-col items-start gap-4 lg:flex-row lg:items-center lg:gap-8">
        <FooterContactForm />
        <ContactAddress />
      </div>
      <div className="mx-auto w-full max-w-5xl flex flex-wrap gap-x-3 gap-y-2 text-[10px] font-bold uppercase tracking-widest items-center">
        <Link to="/" className="hover:text-alert">freemind</Link>
        {sep}
        <Link to="/legal" className="hover:text-alert">{t("start.footer.imprint")}</Link>
        {sep}
        <Link to="/faq" className="hover:text-alert">{t("start.footer.questions")}</Link>
        {sep}
        <Link to="/sogehts" className="hover:text-alert">{t("start.footer.how")}</Link>
      </div>
    </footer>
  );
}
