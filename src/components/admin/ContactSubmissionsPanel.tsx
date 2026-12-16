import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function ContactSubmissionsPanel() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  const { data, isLoading, error } = useQuery({
    queryKey: ['contact-submissions', page],
    queryFn: async () => {
      const { data, error, count } = await supabase.from('contact_submissions').select('id,email,message,newsletter,language,created_at', { count: 'exact' }).order('created_at', { ascending: false }).order('id').range(page * 20, page * 20 + 19);
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
  if (isLoading) return <p role="status">{t('start.contact.loading')}</p>;
  if (error) return <p role="alert">{t('start.contact.loadError')}</p>;
  return <section className="space-y-4">
    <h2 className="text-lg font-semibold">{t('start.contact.adminTitle')}</h2>
    <p className="text-sm text-muted-foreground">{t('start.contact.adminHint')}</p>
    {!data?.rows.length && <p>{t('start.contact.empty')}</p>}
    {data?.rows.map(row => <article key={row.id} className="border border-border rounded-lg p-4 space-y-2">
      <div className="flex flex-wrap justify-between gap-2 text-sm"><a className="underline break-all" href={`mailto:${encodeURIComponent(row.email)}`}>{row.email}</a><time>{new Date(row.created_at).toLocaleString(i18n.language)}</time></div>
      <p className="whitespace-pre-wrap break-words">{row.message}</p>
      <p className="text-xs text-muted-foreground">{t('start.contact.newsletter')} {t(row.newsletter ? 'start.contact.yes' : 'start.contact.no')}</p>
    </article>)}
    <div className="flex gap-2"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('start.contact.previous')}</Button><Button variant="outline" disabled={(page + 1) * 20 >= (data?.count ?? 0)} onClick={() => setPage(page + 1)}>{t('start.contact.next')}</Button></div>
  </section>;
}
