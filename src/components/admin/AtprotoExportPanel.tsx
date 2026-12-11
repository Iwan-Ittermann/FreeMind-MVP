import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';

const CONFIRM = 'VERÖFFENTLICHEN';
type Preview = { question: string; authors: number; opinions: number; messages: number; alreadyQueued: number; samples: { text: string; createdAt: string }[] };

async function call(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('atproto-pds', { body });
  if (error || !data?.ok) throw new Error(data?.error ?? 'failed');
  return data;
}

/** Berlin export: preview (read-only), private outbox, then delayed mixed release behind the global switch. */
export function AtprotoExportPanel({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState('');
  const ok = confirm === CONFIRM;
  const done = () => { setConfirm(''); qc.invalidateQueries({ queryKey: ['atproto-pds-status'] }); };
  const preview = useMutation({ mutationFn: () => call({ action: 'export_preview', eventSlug: 'berlin' }) as Promise<Preview> });
  const enqueue = useMutation({ mutationFn: () => call({ action: 'export_enqueue', eventSlug: 'berlin', confirm: CONFIRM }), onSuccess: done });
  const release = useMutation({ mutationFn: () => call({ action: 'export_release', eventSlug: 'berlin', confirm: CONFIRM }), onSuccess: done });
  const toggle = useMutation({ mutationFn: () => call({ action: 'set_enabled', enabled: !enabled, confirm: CONFIRM }), onSuccess: done });
  const busy = enqueue.isPending || release.isPending || toggle.isPending;

  return (
    <section className="space-y-3 border-t border-border pt-4">
      <h3 className="font-medium text-foreground">{t('admin.atproto.export.title')}</h3>
      <p className="text-sm text-muted-foreground">{t('admin.atproto.export.rule')}</p>
      <Button type="button" variant="outline" onClick={() => preview.mutate()} disabled={preview.isPending}>
        {preview.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t('admin.atproto.export.preview')}
      </Button>
      {preview.data && (
        <div role="status" className="rounded-md border border-border p-3 text-sm space-y-1">
          <p className="text-foreground">{t('admin.atproto.export.previewValue', preview.data)}</p>
          {preview.data.samples.map((s, i) => <p key={i} className="text-muted-foreground break-words">„{s.text.slice(0, 140)}“ · {s.createdAt.slice(0, 13)}h</p>)}
        </div>
      )}
      <label className="block text-sm text-muted-foreground">{t('admin.atproto.export.confirmLabel', { word: CONFIRM })}
        <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1 max-w-xs" />
      </label>
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => enqueue.mutate()} disabled={!ok || busy}>{t('admin.atproto.export.enqueue')}</Button>
        <Button type="button" variant={enabled ? 'outline' : 'destructive'} onClick={() => toggle.mutate()} disabled={(!enabled && !ok) || busy}>
          {enabled ? t('admin.atproto.export.switchOff') : t('admin.atproto.export.switchOn')}
        </Button>
        <Button type="button" variant="destructive" onClick={() => release.mutate()} disabled={!ok || !enabled || busy}>{t('admin.atproto.export.release')}</Button>
      </div>
      {enqueue.data && <p role="status" className="text-sm text-foreground">{t('admin.atproto.export.enqueued', enqueue.data as Record<string, unknown>) as string}</p>}
      {release.data && <p role="status" className="text-sm text-foreground">{t('admin.atproto.export.released', { ...(release.data as Record<string, unknown>), nextAt: release.data.nextAt ? new Date(release.data.nextAt).toLocaleString() : '–' }) as string}</p>}
      {(preview.isError || enqueue.isError || release.isError || toggle.isError) && <p role="alert" className="text-sm text-destructive">{t('admin.atproto.export.error')}</p>}
    </section>
  );
}
