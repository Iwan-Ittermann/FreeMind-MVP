import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Network, Plus, Server, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { AtprotoExportPanel } from './AtprotoExportPanel';

type AtprotoStatus = {
  ok: boolean;
  host: string;
  configured: boolean;
  reachable: boolean;
  enabled: boolean;
  version: string | null;
  outbox: { total: number; pending: number; published: number; failed: number };
};

type TestIdentity = { ok: boolean; did: string; handle: string; sessionVerified: boolean; published: false };

/** Admin-only PDS health and explicit identity test; never publishes content. */
export function AtprotoStatusPanel() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['atproto-pds-status'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('atproto-pds', { body: { action: 'status' } });
      if (error || !data?.ok) throw new Error('status_failed');
      return data as AtprotoStatus;
    },
    retry: false,
  });
  const testIdentity = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('atproto-pds', { body: { action: 'create_test_identity' } });
      if (error || !data?.ok) throw new Error('pds_test_failed');
      return data as TestIdentity;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['atproto-pds-status'] }),
  });

  const testBatch = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('atproto-pds', { body: { action: 'run_test_batch' } });
      if (error || !data?.ok) throw new Error('pds_batch_failed');
      return data as { records: number; verified: number; deleted: number };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['atproto-pds-status'] }),
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg"><Network className="h-5 w-5 text-primary" />{t('admin.atproto.title')}</CardTitle>
          <Badge variant={data?.enabled ? 'destructive' : 'outline'}>{data?.enabled ? t('admin.atproto.on') : t('admin.atproto.publicationOff')}</Badge>
        </div>
        <CardDescription>{t('admin.atproto.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
        {error && <p role="alert" className="text-sm text-destructive">{t('admin.atproto.statusError')}</p>}
        {data && (
          <>
            <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="text-muted-foreground">{t('admin.atproto.server')}</dt><dd className="font-medium text-foreground break-all">{data.host}</dd></div>
              <div><dt className="text-muted-foreground">{t('admin.atproto.health')}</dt><dd className={data.reachable ? 'text-primary' : 'text-destructive'}>{data.reachable ? t('admin.atproto.reachable', { version: data.version ?? '?' }) : t('admin.atproto.unreachable')}</dd></div>
              <div><dt className="text-muted-foreground">{t('admin.atproto.outbox')}</dt><dd className="font-medium text-foreground">{t('admin.atproto.outboxValue', data.outbox)}</dd></div>
              <div><dt className="text-muted-foreground">{t('admin.atproto.switch')}</dt><dd className="font-medium text-foreground">{data.enabled ? t('admin.atproto.on') : t('admin.atproto.off')}</dd></div>
            </dl>
            {!data.configured && <p role="alert" className="text-sm text-destructive">{t('admin.atproto.notConfigured')}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" onClick={() => testIdentity.mutate()} disabled={!data.reachable || !data.configured || testIdentity.isPending}>
                {testIdentity.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                {testIdentity.isPending ? t('admin.atproto.testing') : t('admin.atproto.createTest')}
              </Button>
              <Button type="button" variant="outline" onClick={() => testBatch.mutate()} disabled={!data.reachable || !data.configured || testBatch.isPending}>
                {testBatch.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {testBatch.isPending ? t('admin.atproto.testing') : t('admin.atproto.runBatch')}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => refetch()}><Server className="mr-2 h-4 w-4" />{t('admin.atproto.refresh')}</Button>
            </div>
          </>
        )}
        {data && <AtprotoExportPanel enabled={data.enabled} />}
        {testIdentity.isError && <p role="alert" className="text-sm text-destructive">{t('admin.atproto.testError')}</p>}
        {testBatch.isError && <p role="alert" className="text-sm text-destructive">{t('admin.atproto.batchError')}</p>}
        {testBatch.data && (
          <p role="status" className="flex items-center gap-2 text-sm text-foreground"><CheckCircle2 className="h-4 w-4 text-primary" />{t('admin.atproto.batchSuccess', testBatch.data)}</p>
        )}
        {testIdentity.data && (
          <div role="status" className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm space-y-1">
            <p className="flex items-center gap-2 font-medium text-foreground"><CheckCircle2 className="h-4 w-4 text-primary" />{t('admin.atproto.testSuccess')}</p>
            <p className="break-all text-muted-foreground">{testIdentity.data.handle}</p>
            <p className="flex items-center gap-2 text-muted-foreground"><ShieldCheck className="h-4 w-4" />{t('admin.atproto.noContentPublished')}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
