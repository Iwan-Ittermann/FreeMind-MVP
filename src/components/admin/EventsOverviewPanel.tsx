import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { fetchEventRows as fetchAll } from '@/lib/admin/fetch-event-rows';
import { useAllEvents } from '@/hooks/useAllEvents';
import { CreateEventDialog } from './CreateEventDialog';
import { AtprotoStatusPanel } from './AtprotoStatusPanel';
import { aggregateEventStats, emptyStats } from '@/lib/admin/event-stats';

/** Master dashboard: one tile per registry event, fed only by unified event_* tables. */
export function EventsOverviewPanel() {
  const { t } = useTranslation();
  const { data: events = [] } = useAllEvents();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const remove = async (slug: string, title: string) => {
    if (!window.confirm(t('admin.events.deleteConfirm', { title }))) return;
    const { error } = await supabase.from('events').delete().eq('slug', slug);
    setMsg(error ? { ok: false, text: t('admin.events.deleteError') } : { ok: true, text: t('admin.events.deleted') });
    if (!error) await qc.invalidateQueries({ queryKey: ['all-events'] });
  };
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-event-stats'],
    queryFn: async () => {
      const [signups, participants, sends] = await Promise.all([
        fetchAll<any>('event_signups', 'event_slug, confirmed_at, is_test'),
        fetchAll<any>('event_participants', 'event_slug'),
        fetchAll<any>('event_campaign_sends', 'event_slug, opened_at'),
      ]);
      return aggregateEventStats(signups, participants, sends);
    },
  });

  if (isLoading) return <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />;
  if (error) return <p className="text-sm text-destructive">{t('admin.events.loadError')}</p>;

  return (
    <div className="space-y-4">
    <AtprotoStatusPanel />
    <div className="flex items-center justify-end gap-3 flex-wrap">{msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-primary' : 'text-destructive'}`}>{msg.text}</p>}<CreateEventDialog existing={events.map((e) => e.slug)} /></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((ev) => {
        const s = data?.[ev.slug] ?? emptyStats();
        const metrics: [string, string | number][] = [
          [t('admin.events.signups'), s.signups],
          [t('admin.events.confirmed'), s.confirmed],
          [t('admin.events.participants'), s.participants],
          [t('admin.events.mails'), `${s.mailsSent} (${s.mailsOpened})`],
        ];
        return (
          <div key={ev.slug} className="rounded-lg border border-border bg-card p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-foreground truncate">{ev.title}</h3>
              <span className="text-xs text-muted-foreground truncate">{ev.routes.landing}</span>
            </div>
            {ev.phase === 'draft' && <p className="text-xs text-muted-foreground">{t('admin.events.draft')}</p>}
            <dl className="grid grid-cols-2 gap-2">
              {metrics.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground truncate">{label}</dt>
                  <dd className="text-lg font-semibold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            {(
              <Link to={`/admin/${ev.slug}`} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                {t('admin.events.openDashboard')} <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {ev.phase && (
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(ev.slug, ev.title)}>
                <Trash2 className="w-4 h-4 mr-1" />{t('admin.events.delete')}
              </Button>
            )}
          </div>
        );
      })}
    </div>
    </div>
  );
}
