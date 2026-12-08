import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Loader2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAllEvents } from '@/hooks/useAllEvents';
import { useAuth } from '@/hooks/useAuth';
import { useIsAdmin } from '@/hooks/useAdminRole';
import { fetchEventRows } from '@/lib/admin/fetch-event-rows';
import { aggregateEventStats, emptyStats } from '@/lib/admin/event-stats';
import { aggregateCampaigns } from '@/lib/admin/campaign-stats';
import { EventUserManagement } from '@/components/admin/EventUserManagement';
import { EventMailOverview } from '@/components/admin/EventMailOverview';
import { EventToolsPanel } from '@/components/admin/EventToolsPanel';
import { FakeNodesPanel } from '@/components/admin/FakeNodesPanel';
import { ThemePanel } from '@/components/admin/ThemePanel';
import { TutorialSettingsPanel } from '@/components/admin/TutorialSettingsPanel';
import { AlertTriangle } from 'lucide-react';
import { EVENT_TOOLS } from '@/lib/admin/event-tools';
import { supabase } from '@/integrations/supabase/client';
import type { ContactChannelInfo, EventParticipantRow, EventSendRow, EventSignupRow } from '@/lib/admin/user-management';

/** Role-gated per-event dashboard at /admin/:slug, fed only by unified event_* tables. */
export default function EventAdmin() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const { data: allEvents, isLoading: eventsLoading } = useAllEvents();
  const ev = allEvents?.find((event) => event.slug === slug);
  const { user, loading } = useAuth();
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['event-admin', slug],
    enabled: !!ev && !!isAdmin,
    queryFn: async () => {
      const signupColumns = `id, legacy_id, legacy_table, event_slug, email, created_at, confirmed_at, is_test${EVENT_TOOLS[slug] ? ', passphrase' : ''}`;
      const [signups, participants, sends] = await Promise.all([
        fetchEventRows<EventSignupRow>('event_signups', signupColumns, slug),
        fetchEventRows<EventParticipantRow>('event_participants', 'event_slug, signup_id', slug),
        fetchEventRows<EventSendRow>('event_campaign_sends', 'event_slug, signup_id, campaign_key, opened_at', slug),
      ]);
      // Contact channel kinds only; addresses remain encrypted and are never exposed here.
      const { data: kinds, error: channelError } = await supabase.rpc('event_signup_channel_kinds', { _event_slug: slug });
      if (channelError) throw channelError;
      const channels = new Map<string, ContactChannelInfo>();
      for (const channel of kinds ?? []) channels.set(channel.event_signup_id, { kind: channel.kind, confirmed: channel.confirmed });
      return { signups, participants, sends, channels };
    },
  });

  const view = useMemo(() => {
    if (!data) return null;
    return {
      stats: aggregateEventStats(data.signups, data.participants, data.sends)[slug] ?? emptyStats(),
      campaigns: aggregateCampaigns(data.sends),
    };
  }, [data, slug]);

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
  if (!ev) return <div className="min-h-screen bg-background p-8 text-foreground">{t('admin.eventAdmin.unknown', { slug })}</div>;

  const stats = view?.stats ?? emptyStats();
  const funnel: [string, number][] = [
    [t('admin.events.signups'), stats.signups],
    [t('admin.events.confirmed'), stats.confirmed],
    [t('admin.events.participants'), stats.participants],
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
        {view && data && (
          <Tabs defaultValue={EVENT_TOOLS[slug] ? 'tools' : 'people'}>
            <TabsList className="mb-4 flex-wrap h-auto">
              {EVENT_TOOLS[slug] && <TabsTrigger value="tools">{t('admin.eventAdmin.tabTools')}</TabsTrigger>}
              <TabsTrigger value="overview">{t('admin.eventAdmin.tabOverview')}</TabsTrigger>
              <TabsTrigger value="people">{t('admin.eventAdmin.tabPeople')}</TabsTrigger>
              <TabsTrigger value="mails">{t('admin.eventAdmin.tabMails')}</TabsTrigger>
              <TabsTrigger value="fake">{t('admin.eventAdmin.tabFake')}</TabsTrigger>
              <TabsTrigger value="theme">{t('admin.eventAdmin.tabTheme')}</TabsTrigger>
              <TabsTrigger value="tutorial">{t('admin.eventAdmin.tabTutorial')}</TabsTrigger>
            </TabsList>

            {EVENT_TOOLS[slug] && <TabsContent value="tools"><EventToolsPanel slug={slug} /></TabsContent>}

            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                {funnel.map(([label, value], index) => (
                  <div key={label} className="rounded-lg border border-border bg-card p-4 min-w-0">
                    <div className="text-xs text-muted-foreground truncate">{label}</div>
                    <div className="text-2xl font-semibold text-foreground">{value}</div>
                    {index > 0 && funnel[index - 1][1] > 0 && <div className="text-xs text-muted-foreground">{Math.round((value / funnel[index - 1][1]) * 100)}%</div>}
                  </div>
                ))}
                <div className="rounded-lg border border-border bg-card p-4 min-w-0">
                  <div className="text-xs text-muted-foreground truncate">{t('admin.events.mails')}</div>
                  <div className="text-2xl font-semibold text-foreground">{stats.mailsSent} ({stats.mailsOpened})</div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="people">
              <EventUserManagement slug={slug} signups={data.signups} participants={data.participants} sends={data.sends} channels={data.channels} onRefresh={() => refetch()} />
            </TabsContent>
            <TabsContent value="mails"><EventMailOverview campaigns={view.campaigns} /></TabsContent>
            <TabsContent value="fake"><div className="max-w-2xl"><FakeNodesPanel /></div></TabsContent>
            <TabsContent value="theme"><div role="alert" className="mb-4 flex gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />{t('admin.eventAdmin.globalWarning')}</div><ThemePanel /></TabsContent>
            <TabsContent value="tutorial"><div className="max-w-2xl"><div role="alert" className="mb-4 flex gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />{t('admin.eventAdmin.globalWarning')}</div><TutorialSettingsPanel /></div></TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}
