import { useEffect, useState } from "react";
import { SiteShell } from "@/components/landing/SiteShell";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function Fragen() {
  const { t, i18n } = useTranslation();
  // Fixed bilingual list from the translation files; the old faq_items table has no editor any more.
  const items = t("faq.items", { returnObjects: true }) as Array<{ q: string; a: string }>;
  const [question, setQuestion] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    document.title = t("faq.docTitle");
  }, [t, i18n.language]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const q = question.trim();
    if (q.length < 10) {
      setFormError(t("faq.tooShort"));
      return;
    }
    if (q.length > 1000) {
      setFormError(t("faq.tooLong"));
      return;
    }
    const mail = email.trim();
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setFormError(t("faq.invalidEmail"));
      return;
    }
    setSending(true);
    const { data, error } = await supabase.functions.invoke("submit-question", {
      body: { question: q, email: mail },
    });
    setSending(false);
    if (error || !data?.ok) {
      setFormError(t("faq.error"));
      return;
    }
    setSent(true);
    setQuestion("");
    setEmail("");
  }

  return (
    <SiteShell>
      <div style={{ maxWidth: 720, margin: "0 auto", color: "#0f1b3d" }}>
        <Link to="/" style={{ fontSize: 13, color: "#0f1b3d", textDecoration: "none", opacity: 0.7 }}>
          ← {t("faq.back")}
        </Link>
        <h1 className="font-display font-black uppercase tracking-tighter leading-[0.9] text-4xl sm:text-5xl" style={{ margin: "16px 0 12px" }}>{t("faq.title")}</h1>
        <p style={{ margin: "0 0 32px", opacity: 0.75 }}>{t("faq.subtitle")}</p>

        <Accordion type="multiple" className="w-full">
          {items.map((it) => (
            <AccordionItem key={it.q} value={it.q} className="border-b border-[#0f1b3d]/20">
              <AccordionTrigger className="text-left text-base font-medium text-[#0f1b3d] hover:no-underline">
                {it.q}
              </AccordionTrigger>
              <AccordionContent className="text-[#0f1b3d]/80 whitespace-pre-wrap leading-relaxed">
                {it.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        {/* Ask a question */}
        <h2 style={{ fontSize: 22, margin: "48px 0 8px" }}>{t("faq.askTitle")}</h2>
        <p style={{ margin: "0 0 16px", opacity: 0.75, fontSize: 14 }}>
          {t("faq.askIntro")}
        </p>

        {sent ? (
          <div style={{ background: "#fff", border: "1px solid #0f1b3d", padding: 16, fontSize: 14 }}>
            {t("faq.thanks")}
            <button
              type="button"
              onClick={() => setSent(false)}
              style={{ ...ghost, marginLeft: 12 }}
            >
              {t("faq.another")}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} style={{ background: "#fff", border: "1px solid #0f1b3d", padding: 16 }}>
            <label style={label} htmlFor="q">{t("faq.questionLabel")}</label>
            <textarea
              id="q"
              rows={4}
              maxLength={1000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t("faq.questionPlaceholder")}
              style={{ ...input, resize: "vertical" }}
            />
            <label style={label} htmlFor="qmail">{t("faq.emailLabel")}</label>
            <input
              id="qmail"
              type="email"
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="du@example.com"
              style={input}
            />
            {formError && <p style={{ color: "#b3261e", fontSize: 13, margin: "8px 0 0" }}>{formError}</p>}
            <button
              type="submit"
              disabled={sending}
              style={{
                marginTop: 12, padding: "10px 16px", background: "#0f1b3d", color: "#fff",
                border: 0, fontSize: 13, cursor: sending ? "not-allowed" : "pointer",
                textTransform: "uppercase", letterSpacing: "0.05em",
              }}
            >
              {sending ? t("faq.sending") : t("faq.send")}
            </button>
          </form>
        )}
      </div>
    </SiteShell>
  );
}

const label: React.CSSProperties = { display: "block", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", opacity: 0.7, margin: "8px 0 4px" };
const input: React.CSSProperties = { width: "100%", padding: 8, border: "1px solid #0f1b3d", fontSize: 14, background: "#fff", color: "#0f1b3d" };
const ghost: React.CSSProperties = { padding: "6px 12px", background: "transparent", color: "#0f1b3d", border: "1px solid #0f1b3d", fontSize: 12, cursor: "pointer" };
