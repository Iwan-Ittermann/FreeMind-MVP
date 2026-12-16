import { useTranslation } from 'react-i18next';
import contactLine from '@/assets/contact-line.jpg.asset.json';

/** Deliberately no mailto, email alt text or machine-readable address. OCR is still possible. */
export function ContactAddress() {
  const { t } = useTranslation();
  return <img src={contactLine.url} alt={t('start.newsletter.contactImage')} className="inline-block h-6 w-auto max-w-full object-contain mix-blend-multiply" />;
}