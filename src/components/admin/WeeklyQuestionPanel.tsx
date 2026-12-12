import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAllEvents } from '@/hooks/useAllEvents';
import { useUpdateAppSetting } from '@/hooks/useAppSettings';
import { FEATURED_KEY, useFeaturedEvent } from '@/hooks/useFeaturedEvent';
import { percentages, winnerId } from '@/lib/landing/featured';
import type { VoteOption } from '@/hooks/useQuestionVote';
import { CreateEventDialog } from './CreateEventDialog';

interface AdminVote {
  status: string;
  round: { id: string; startsAt: string; endsAt: string; closed: boolean } | null;
  options?: VoteOption[];
  counts?: Record<string, number>;
  total?: number;
  perHour?: { hour: string; count: number }[];
  topNetShare?: number;
  clusterWarning?: boolean;
}

const MAX_OPTIONS = 4;
const emptyRows = () => Array.from({ length: MAX_OPTIONS }, () => ({ de: '', en: '' }));
type Msg = { ok: boolean; text: string } | null;
const Status = ({ msg }: { msg: Msg }) => msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-sm ${msg.ok ? 'text-primary' : 'text-destructive'}`}>{msg.ok ? '✓ ' : ''}{msg.text}</p>;

/** Master dashboard: label the current question, start the weekly vote and watch it. */
export function WeeklyQuestionPanel() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const { data: events = [] } = useAllEvents();
  const { featuredSlug } = useFeaturedEvent();
  const updateSetting = useUpdateAppSetting();
  const [featuredMsg, setFeaturedMsg] = useState<Msg>(null);
  const [rows, setRows] = useState(emptyRows);
  const [starting, setStarting] = useState(false);
  const [roundMsg, setRoundMsg] = useState<Msg>(null);

  const vote = useQuery({
    queryKey: ['question-vote-admin'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('question-vote', { body: { action: 'admin' } });
      if (error) throw error;
      return data as AdminVote;
    },
    refetchInterval: 60_000,
  });

  const setFeatured = async (slug: string) => {
    setFeaturedMsg(null);
    try {
      await updateSetting.mutateAsync({ key: FEATURED_KEY, value: slug });
      await qc.invalidateQueries({ queryKey: ['featured-event-slug'] });
      setFeaturedMsg({ ok: true, text: t('admin.weekly.featuredSaved') });
    } catch { setFeaturedMsg({ ok: false, text: t('admin.weekly.featuredError') }); }
  };

  const startRound = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = rows.map((r) => ({ de: r.de.trim(), en: r.en.trim() })).filter((r) => r.de);
    if (filled.length < 2) { setRoundMsg({ ok: false, text: t('admin.weekly.needTwo') }); return; }
    if (vote.data?.round && !vote.data.round.closed && !window.confirm(t('admin.weekly.replaceConfirm'))) return;
    setStarting(true); setRoundMsg(null);
    const { data: round, error } = await supabase.from('question_vote_rounds').insert({}).select('id').single();
    const { error: optError } = round
      ? await supabase.from('question_vote_options').insert(filled.map((r, i) => ({ round_id: round.id, text_de: r.de, text_en: r.en, position: i })))
      : { error };
    // A round without questions would hide the previous one on the start page.
    if (round && optError) await supabase.from('question_vote_rounds').delete().eq('id', round.id);
    setStarting(false);
    if (error || optError) { setRoundMsg({ ok: false, text: t('admin.weekly.startError') }); return; }
    setRows(emptyRows());
    setRoundMsg({ ok: true, text: t('admin.weekly.started') });
    await Promise.all([qc.invalidateQueries({ queryKey: ['question-vote-admin'] }), qc.invalidateQueries({ queryKey: ['question-vote'] })]);
  };

  const v = vote.data;
  const pct = v?.counts ? percentages(v.counts) : {};
  const winner = v?.round?.closed && v.counts ? winnerId(v.counts) : null;
  const winnerText = v?.options?.find((o) => o.id === winner)?.text_de;
  const fmt = (iso: string) => new Date(iso).toLocaleString(i18n.language?.startsWith('de') ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  const hours = (v?.perHour ?? []).slice(-24);
  const peak = Math.max(1, ...hours.map((h) => h.count));
  const card = 'rounded-lg border border-border bg-card p-4 space-y-3 min-w-0';

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={card}>
        <h3 className="font-semibold text-foreground">{t('admin.weekly.featuredTitle')}</h3>
        <p className="text-sm text-muted-foreground">{t('admin.weekly.featuredHint')}</p>
        <Label htmlFor="featured-event" className="sr-only">{t('admin.weekly.featuredTitle')}</Label>
        <select
          id="featured-event"
          value={featuredSlug ?? ''}
          disabled={updateSetting.isPending}
          onChange={(e) => setFeatured(e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="">{t('admin.weekly.featuredNone')}</option>
          {events.map((ev) => <option key={ev.slug} value={ev.slug}>{ev.title} (/{ev.slug})</option>)}
        </select>
        <Status msg={featuredMsg} />
      </section>

      <section className={card}>
        <h3 className="font-semibold text-foreground">{t('admin.weekly.newTitle')}</h3>
        <p className="text-sm text-muted-foreground">{t('admin.weekly.newHint')}</p>
        <form onSubmit={startRound} className="space-y-3">
          {rows.map((row, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              {(['de', 'en'] as const).map((l) => (
                <div key={l} className="space-y-1">
                  <Label htmlFor={`vote-${l}-${i}`} className="text-xs">{t(l === 'de' ? 'admin.weekly.questionDe' : 'admin.weekly.questionEn', { n: i + 1 })}</Label>
                  <Input id={`vote-${l}-${i}`} value={row[l]} maxLength={200} onChange={(e) => { setRoundMsg(null); setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [l]: e.target.value } : r))); }} />
                </div>
              ))}
            </div>
          ))}
          <div className="flex items-center gap-3 flex-wrap">
            <Button type="submit" disabled={starting}>{starting ? t('admin.weekly.starting') : t('admin.weekly.start')}</Button>
            <Status msg={roundMsg} />
          </div>
        </form>
      </section>

      <section className={`${card} lg:col-span-2`}>
        {vote.isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        ) : vote.isError ? (
          <p role="alert" className="text-sm text-destructive">{t('admin.weekly.loadError')}</p>
        ) : !v?.round ? (
          <p className="text-sm text-muted-foreground">{t('admin.weekly.noRound')}</p>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h3 className="font-semibold text-foreground">{t(v.round.closed ? 'admin.weekly.lastTitle' : 'admin.weekly.currentTitle')}</h3>
              <p className="text-xs text-muted-foreground">
                {t(v.round.closed ? 'admin.weekly.endedAt' : 'admin.weekly.endsAt', { date: fmt(v.round.endsAt) })} · {t('admin.weekly.total', { count: v.total ?? 0 })}
              </p>
            </div>
            <ul className="space-y-2">
              {(v.options ?? []).map((o) => (
                <li key={o.id} className="relative overflow-hidden rounded-md border border-border px-3 py-2">
                  <div aria-hidden="true" className="absolute inset-y-0 left-0 bg-primary/30" style={{ width: `${pct[o.id] ?? 0}%` }} />
                  <div className="relative flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words text-foreground">{o.text_de}{winner === o.id ? ' ★' : ''}</span>
                    <span className="shrink-0 font-semibold text-foreground">{v.counts?.[o.id] ?? 0} · {pct[o.id] ?? 0}%</span>
                  </div>
                </li>
              ))}
            </ul>
            {winnerText && <CreateEventDialog existing={events.map((e) => e.slug)} prefillTitle={winnerText} triggerLabel={t('admin.weekly.winnerCreate')} />}
            <div className="space-y-2 border-t border-border pt-3">
              <h4 className="text-sm font-semibold text-foreground">{t('admin.weekly.monitorTitle')}</h4>
              {v.clusterWarning ? (
                <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="w-4 h-4 shrink-0" />{t('admin.weekly.warning')}</p>
              ) : (
                <p className="text-sm text-muted-foreground">{t('admin.weekly.noWarning')}</p>
              )}
              <p className="text-xs text-muted-foreground">{t('admin.weekly.topNet', { share: Math.round((v.topNetShare ?? 0) * 100) })}</p>
              {hours.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{t('admin.weekly.perHour')}</p>
                  <ol className="flex h-16 items-end gap-1">
                    {hours.map((h) => (
                      <li key={h.hour} title={`${fmt(h.hour)}: ${h.count}`} className="flex-1 min-w-0 bg-primary" style={{ height: `${(h.count / peak) * 100}%` }}>
                        <span className="sr-only">{fmt(h.hour)}: {h.count}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
