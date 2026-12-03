import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { EVENTS } from '@/config/events/registry';
import { aggregateEventStats, emptyStats } from '@/lib/admin/event-stats';

/** Paginates past the 1000-row API limit. */
async function fetchAll<T>(table: 'event_signups' | 'event_participants' | 'event_campaign_sends', columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).range(from, from + 999);
    if (error) throw error;
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

/** Master dashboard: one tile per registry event, fed only by unified event_* tables. */
export function EventsOverviewPanel() {
  const { t } = useTranslation();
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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {EVENTS.map((ev) => {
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
              <h3 className="font-semibold text-foreground truncate">{ev.slug}</h3>
              <span className="text-xs text-muted-foreground truncate">{ev.routes.landing}</span>
            </div>
            <dl className="grid grid-cols-2 gap-2">
              {metrics.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground truncate">{label}</dt>
                  <dd className="text-lg font-semibold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            {ev.routes.admin !== '/admin' && (
              <Link to={ev.routes.admin} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                {t('admin.events.openDashboard')} <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
