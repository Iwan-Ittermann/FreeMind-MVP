import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { newsletterSubmissionSchema } from '@/lib/contact-submission';

export function FooterContactForm() {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (state === 'sending') return;
    setError('');
    const parsed = newsletterSubmissionSchema.safeParse({ email, trap, purpose: 'newsletter', language: i18n.language.startsWith('de') ? 'de' : 'en' });
    if (!parsed.success) { setError(t('start.newsletter.invalid')); return; }
    setState('sending');
    try {
      const { data, error: requestError } = await supabase.functions.invoke('footer-contact', { body: parsed.data });
      if (requestError || data?.status !== 'ok') throw new Error('not_saved');
      setState('sent'); setEmail('');
    } catch { setState('idle'); setError(t('start.newsletter.error')); }
  }
  return (
    <form onSubmit={submit} aria-label={t('start.newsletter.title')} className="w-60 max-w-full space-y-1">
      {state === 'sent' ? <p role="status" className="text-xs">{t('start.newsletter.sent')}</p> : <>
        <div className="flex items-center gap-2 border-b border-foreground/30">
          <label htmlFor={`${id}-email`} className="sr-only">{t('start.contact.email')}</label>
          <input id={`${id}-email`} type="email" required maxLength={255} autoComplete="email" value={email} onChange={ev => setEmail(ev.target.value)} placeholder={t('start.newsletter.placeholder')} className="w-full min-w-0 bg-transparent py-2 text-xs outline-none placeholder:text-muted-foreground" />
          <button type="submit" disabled={state === 'sending'} aria-label={t('start.newsletter.submit')} className="shrink-0 px-1 py-2 text-base hover:text-alert disabled:opacity-50">→</button>
        </div>
        <div className="hidden" aria-hidden="true"><label htmlFor={`${id}-trap`}>Website</label><input id={`${id}-trap`} tabIndex={-1} autoComplete="off" value={trap} onChange={ev => setTrap(ev.target.value)} /></div>
        <p className="text-[10px] leading-relaxed text-muted-foreground">{t('start.newsletter.note')} <Link to="/legal" className="underline hover:text-alert">{t('start.contact.privacyLink')}</Link></p>
        {error && <p role="alert" className="text-xs text-alert">{error}</p>}
      </>}
    </form>
  );
}
