import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { contactSubmissionSchema } from '@/lib/contact-submission';

export function FooterContactForm() {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [newsletter, setNewsletter] = useState(false);
  const [trap, setTrap] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (state === 'sending') return;
    setError('');
    const parsed = contactSubmissionSchema.safeParse({ email, message, newsletter, trap, language: i18n.language.startsWith('de') ? 'de' : 'en' });
    if (!parsed.success) { setError(t('start.contact.invalid')); return; }
    setState('sending');
    try {
      const { data, error: requestError } = await supabase.functions.invoke('footer-contact', { body: parsed.data });
      if (requestError || data?.status !== 'ok') throw new Error('not_saved');
      setState('sent'); setEmail(''); setMessage(''); setNewsletter(false);
    } catch { setState('idle'); setError(t('start.contact.error')); }
  }
  const field = 'w-full min-w-0 bg-transparent border-b border-foreground/30 py-2 text-sm outline-none focus:border-alert placeholder:text-muted-foreground';
  return (
    <form onSubmit={submit} aria-label={t('start.contact.title')} className="mx-auto mb-8 w-full max-w-5xl space-y-3">
      <h2 className="text-xs font-bold uppercase tracking-widest">{t('start.contact.title')}</h2>
      {state === 'sent' ? <p role="status" className="text-sm">{t('start.contact.sent')}</p> : <>
        <div className="grid gap-3 lg:grid-cols-[1fr_2fr_auto] lg:items-end">
          <div><label htmlFor={`${id}-email`} className="sr-only">{t('start.contact.email')}</label><input id={`${id}-email`} type="email" required maxLength={255} autoComplete="email" value={email} onChange={ev => setEmail(ev.target.value)} placeholder={t('start.contact.email')} className={field} /></div>
          <div><label htmlFor={`${id}-message`} className="sr-only">{t('start.contact.message')}</label><textarea id={`${id}-message`} required maxLength={2000} rows={1} value={message} onChange={ev => setMessage(ev.target.value)} placeholder={t('start.contact.message')} className={`${field} resize-y min-h-[38px] max-h-40`} /></div>
          <button type="submit" disabled={state === 'sending'} className="justify-self-start py-2 text-xs font-bold uppercase tracking-widest hover:text-alert disabled:opacity-50">{t(state === 'sending' ? 'start.contact.sending' : 'start.contact.send')} <span aria-hidden="true">→</span></button>
        </div>
        <div className="hidden" aria-hidden="true"><label htmlFor={`${id}-trap`}>Website</label><input id={`${id}-trap`} tabIndex={-1} autoComplete="off" value={trap} onChange={ev => setTrap(ev.target.value)} /></div>
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <legend className="float-left mr-4">{t('start.contact.newsletter')}</legend>
          <label className="inline-flex items-center gap-1.5"><input type="radio" name={`${id}-newsletter`} checked={!newsletter} onChange={() => setNewsletter(false)} className="accent-current" />{t('start.contact.no')}</label>
          <label className="inline-flex items-center gap-1.5"><input type="radio" name={`${id}-newsletter`} checked={newsletter} onChange={() => setNewsletter(true)} className="accent-current" />{t('start.contact.yes')}</label>
        </fieldset>
        <p className="text-[11px] leading-relaxed text-muted-foreground">{t('start.contact.privacy')} <Link to="/legal" className="underline hover:text-alert">{t('start.contact.privacyLink')}</Link></p>
        {error && <p role="alert" className="text-xs text-alert">{error}</p>}
      </>}
    </form>
  );
}
