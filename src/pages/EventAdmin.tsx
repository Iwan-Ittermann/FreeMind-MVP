import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ExternalLink, Loader2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAllEvents } from '@/hooks/useAllEvents';
import { useAuth } from '@/hooks/useAuth';
import { useIsAdmin } from '@/hooks/useAdminRole';
import { fetchEventRows } from '@/lib/admin/fetch-event-rows';
import { aggregateEventStats, emptyStats } from '@/lib/admin/event-stats';
import { aggregateCampaigns } from '@/lib/admin/campaign-stats';
import Admin2 from '@/pages/Admin2';
import Admin3 from '@/pages/Admin3';
import GutefrageAdmin from '@/pages/GutefrageAdmin';
import { supabase } from '@/integrations/supabase/client';
import { resendContactConfirm } from '@/lib/event-join';

/** Channel kind + confirmation for one signup; addresses are never shown. */
function ChannelCell({ channel, signupId }: { channel?: { kind: string; confirmed: boolean }; signupId: string }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<string | null>(null);
  if (!channel) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex items-center gap-2">
      {t(`eventJoin.kind.${channel.kind}`)} {channel.confirmed ? '✓' : `· ${t('admin.eventAdmin.unconfirmed')}`}
      {!channel.confirmed && (
        <Button size="sm" variant="outline" className="h-7 text-xs" disabled={status === 'busy'}
          onClick={async () => { setStatus('busy'); setStatus(await resendContactConfirm(signupId)); }}>
          {status === 'ok' ? t('admin.eventAdmin.resent') : t('admin.eventAdmin.resend')}
        </Button>
      )}
    </span>
  );
}

/** Full working toolset per event (templates, sends, resends, passphrases, IPs, bans, polarization). */
const TOOLS: Record<string, () => JSX.Element> = {
  main: () => <Admin2 embedded />,
  wedium: () => <Admin3 embedded />,
  gutefrage: () => <GutefrageAdmin embedded />,
};

interface SignupRow { id: string; event_slug: string; email: string | null; created_at: string; confirmed_at: string | null; is_test: boolean }
interface ParticipantRow { event_slug: string; signup_id: string }
interface SendRow { event_slug: string; signup_id: string; campaign_key: string; opened_at: string | null }

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }) : '—';

/** Role-gated per-event dashboard at /admin/:slug, fed only by unified event_* tables. */
export default function EventAdmin() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const { data: allEvents, isLoading: eventsLoading } = useAllEvents();
  const ev = allEvents?.find((e) => e.slug === slug);
  const { user, loading } = useAuth();
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();
  const [filter, setFilter] = useState('');
  const [showTest, setShowTest] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['event-admin', slug],
    enabled: !!ev && !!isAdmin,
    queryFn: async () => {
      const [signups, participants, sends] = await Promise.all([
        fetchEventRows<SignupRow>('event_signups', 'id, event_slug, email, created_at, confirmed_at, is_test', slug),
        fetchEventRows<ParticipantRow>('event_participants', 'event_slug, signup_id', slug),
        fetchEventRows<SendRow>('event_campaign_sends', 'event_slug, signup_id, campaign_key, opened_at', slug),
      ]);
      // Contact channel kinds (never addresses) for dashboard-created events.
      const { data: kinds } = await supabase.rpc('event_signup_channel_kinds', { _event_slug: slug });
      const channels = new Map<string, { kind: string; confirmed: boolean }>();
      for (const k of kinds ?? []) channels.set(k.event_signup_id, { kind: k.kind, confirmed: k.confirmed });
      return { signups, participants, sends, channels };
    },
  });

  const view = useMemo(() => {
    if (!data) return null;
    const stats = aggregateEventStats(data.signups, data.participants, data.sends)[slug] ?? emptyStats();
    const participantIds = new Set(data.participants.map((p) => p.signup_id));
    const mailsBySignup = new Map<string, number>();
    for (const s of data.sends) mailsBySignup.set(s.signup_id, (mailsBySignup.get(s.signup_id) ?? 0) + 1);
    const q = filter.trim().toLowerCase();
    const rows = data.signups
      .filter((s) => (showTest || !s.is_test) && (!q || (s.email ?? '').toLowerCase().includes(q)))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { stats, participantIds, mailsBySignup, rows, campaigns: aggregateCampaigns(data.sends) };
  }, [data, slug, filter, showTest]);

  if (loading || adminLoading || eventsLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  }
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md text-center space-y-4 bg-card border border-border rounded-lg p-6">
          <Shield className="w-8 h-8 text-primary mx-auto" />
          <p className="text-foreground">{t('admin.eventAdmin.needAdmin')}</p>
          <Button asChild><Link to="/admin">{t('admin.eventAdmin.toAdmin')}</Link></Button>
        </div>
      </div>
    );
  }
  if (!ev) {
    return <div className="min-h-screen bg-background p-8 text-foreground">{t('admin.eventAdmin.unknown', { slug })}</div>;
  }

  const s = view?.stats ?? emptyStats();
  const funnel: [string, number][] = [
    [t('admin.events.signups'), s.signups],
    [t('admin.events.confirmed'), s.confirmed],
    [t('admin.events.participants'), s.participants],
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" asChild><Link to="/admin" aria-label={t('admin.eventAdmin.back')}><ArrowLeft className="w-5 h-5" /></Link></Button>
          <h1 className="text-lg font-semibold text-foreground truncate">{ev.title}</h1>
          <span className="text-xs text-muted-foreground truncate">{ev.routes.landing}</span>
        </div>
      </header>
      <main className="container mx-auto px-4 py-6">
        {isLoading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
        {error && <p className="text-sm text-destructive">{t('admin.events.loadError')}</p>}
        {view && (
          <Tabs defaultValue={TOOLS[slug] ? "tools" : "overview"}>
            <TabsList className="mb-4 flex-wrap h-auto">
              {TOOLS[slug] && <TabsTrigger value="tools">{t('admin.eventAdmin.tabTools')}</TabsTrigger>}
              <TabsTrigger value="overview">{t('admin.eventAdmin.tabOverview')}</TabsTrigger>
              <TabsTrigger value="people">{t('admin.eventAdmin.tabPeople')}</TabsTrigger>
              <TabsTrigger value="mails">{t('admin.eventAdmin.tabMails')}</TabsTrigger>
            </TabsList>

            {TOOLS[slug] && (
              <TabsContent value="tools" className="rounded-lg overflow-hidden">
                {TOOLS[slug]()}
              </TabsContent>
            )}

            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                {funnel.map(([label, value], i) => (
                  <div key={label} className="rounded-lg border border-border bg-card p-4 min-w-0">
                    <div className="text-xs text-muted-foreground truncate">{label}</div>
                    <div className="text-2xl font-semibold text-foreground">{value}</div>
                    {i > 0 && funnel[i - 1][1] > 0 && (
                      <div className="text-xs text-muted-foreground">{Math.round((value / funnel[i - 1][1]) * 100)}%</div>
                    )}
                  </div>
                ))}
                <div className="rounded-lg border border-border bg-card p-4 min-w-0">
                  <div className="text-xs text-muted-foreground truncate">{t('admin.events.mails')}</div>
                  <div className="text-2xl font-semibold text-foreground">{s.mailsSent} ({s.mailsOpened})</div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="people" className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t('admin.eventAdmin.search')} className="max-w-xs" />
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input type="checkbox" checked={showTest} onChange={(e) => setShowTest(e.target.checked)} />
                  {t('admin.eventAdmin.showTest')}
                </label>
                <span className="text-sm text-muted-foreground">{view.rows.length}</span>
              </div>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="text-left p-2">{t('admin.eventAdmin.email')}</th>
                      <th className="text-left p-2">{t('admin.eventAdmin.signedUp')}</th>
                      <th className="text-left p-2">{t('admin.events.confirmed')}</th>
                      <th className="text-left p-2">{t('admin.events.participants')}</th>
                      <th className="text-right p-2">{t('admin.eventAdmin.mailCount')}</th>
                      <th className="text-left p-2">{t('admin.eventAdmin.channel')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.rows.map((r) => (
                      <tr key={r.id} className="border-t border-border text-foreground">
                        <td className="p-2 break-all">{r.email ?? t('admin.eventAdmin.noEmail')}{r.is_test ? ' · test' : ''}</td>
                        <td className="p-2 whitespace-nowrap">{fmt(r.created_at)}</td>
                        <td className="p-2 whitespace-nowrap">{fmt(r.confirmed_at)}</td>
                        <td className="p-2">{view.participantIds.has(r.id) ? '✓' : '—'}</td>
                        <td className="p-2 text-right">{view.mailsBySignup.get(r.id) ?? 0}</td>
                        <td className="p-2 whitespace-nowrap">
                          <ChannelCell channel={data?.channels.get(r.id)} signupId={r.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value="mails">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-muted-foreground">
                    <tr>
                      <th className="text-left p-2">{t('admin.eventAdmin.campaign')}</th>
                      <th className="text-right p-2">{t('admin.eventAdmin.sent')}</th>
                      <th className="text-right p-2">{t('admin.eventAdmin.opened')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.campaigns.map((c) => (
                      <tr key={c.key} className="border-t border-border text-foreground">
                        <td className="p-2 break-all">{c.key}</td>
                        <td className="p-2 text-right">{c.sent}</td>
                        <td className="p-2 text-right">{c.opened}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
