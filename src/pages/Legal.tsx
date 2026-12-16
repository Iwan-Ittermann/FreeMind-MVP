import { Link } from "react-router-dom";
import { SiteShell } from "@/components/landing/SiteShell";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";

export default function Legal() {
  const { t } = useTranslation();
  const note = t("legalPage.germanOnly");
  return (
    <SiteShell>
      <div className="max-w-2xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("legalPage.back")}
        </Link>

        <h1 className="font-display font-black uppercase tracking-tighter leading-[0.9] text-4xl sm:text-5xl mb-8">{t("legalPage.title")}</h1>
        {note && <p className="mb-6 text-sm text-muted-foreground">{note}</p>}

        <div lang="de" className="space-y-6 text-foreground/90">
          <div className="space-y-1">
            <p>Digital Peace Talks gUG (haftungsbeschränkt)</p>
            <p>Kurt-Schumacher-Straße 74</p>
            <p>c/o flexdienst – #20159</p>
            <p>67663 Kaiserslautern</p>
          </div>

          <div className="space-y-1">
            <p></p>
            <p></p>
          </div>

          <div className="space-y-1">
            <p>Vertreten durch: Iwan Ittermann</p>
            <p>
              E-Mail:{" "}
              <a href="mailto:impressum@freemind.city" className="text-primary hover:underline">
                impressum@freemind.city
              </a>
            </p>
          </div>

          <div className="pt-6 border-t border-border">
            <h2 className="text-xl font-semibold mb-3">Kontaktformular und Datenschutz</h2>
            <p>
              Wenn du das Kontaktformular nutzt, speichern wir deine E-Mail-Adresse, Nachricht,
              Sprache und freiwillige Newsletter-Auswahl zur Bearbeitung deiner Anfrage. Die
              Anfrage ist nur für Administratoren sichtbar und wird dem Projektbesitzer per
              E-Mail gemeldet. Zur Begrenzung wiederholter Einsendungen speichern wir einen
              geschützten Hash deiner IP-Adresse, nicht die IP-Adresse selbst.
            </p>
            <p className="mt-3">
              Die Newsletter-Auswahl vermerkt derzeit nur dein Interesse. Sie ist keine
              bestätigte Newsletter-Anmeldung und löst keinen Newsletter-Versand aus.
              Bei Fragen oder Löschwünschen kannst du dich an die oben genannte E-Mail-Adresse wenden.
            </p>
          </div>

          <div className="pt-6 border-t border-border">
            <h2 className="text-xl font-semibold mb-3 break-words [overflow-wrap:anywhere]">Verbraucherstreitbeilegung/Universalschlichtungsstelle</h2>
            <p>
              Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
              Verbraucherschlichtungsstelle teilzunehmen.
            </p>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
