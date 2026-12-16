import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useAppSetting, useUpdateAppSetting } from '@/hooks/useAppSettings';
import { useCreateFakeNode, useDeleteFakeNode, useFakeNodes } from '@/hooks/useFakeNodes';

/** Resolves the event's single topic from its app_settings short-code key. */
function useEventTopic(settingKey?: string, shortCode?: string) {
  return useQuery({
    queryKey: ['event-topic', settingKey, shortCode],
    enabled: !!settingKey || !!shortCode,
    queryFn: async () => {
      const { data: setting, error: settingError } = settingKey ? await supabase.from('app_settings').select('value').eq('key', settingKey).maybeSingle() : { data: null, error: null };
      if (settingError) throw settingError;
      const code = shortCode || setting?.value;
      if (!code) return null;
      const { data: topic, error } = await supabase.from('topics').select('id, title').eq('short_code', code).maybeSingle();
      if (error) throw error;
      return topic ?? null;
    },
  });
}

/** Fake nodes of exactly one event topic: AI batch generation, manual add, single delete. */
export function FakeNodesPanel({ topicSettingKey, topicShortCode }: { topicSettingKey?: string; topicShortCode?: string }) {
  const { t, i18n } = useTranslation();
  const { data: topic, isLoading } = useEventTopic(topicSettingKey, topicShortCode);
  if (isLoading) return <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />;
  if (!topic) return <p className="text-sm text-muted-foreground">{t('admin.fake.noTopic')}</p>;
  return <TopicFakeNodes topicId={topic.id} title={topic.title} language={i18n.language.startsWith('en') ? 'en' : 'de'} />;
}

function TopicFakeNodes({ topicId, title, language }: { topicId: string; title: string; language: 'de' | 'en' }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: nodes = [], isLoading } = useFakeNodes(topicId);
  const create = useCreateFakeNode();
  const remove = useDeleteFakeNode();
  const { data: hideSetting } = useAppSetting(`hide_fake_nodes_${topicId}`);
  const updateSetting = useUpdateAppSetting();
  const hidden = hideSetting?.value === 'true';
  const [count, setCount] = useState(5);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const generate = async () => {
    setBusy(true); setStatus(null);
    const { data, error } = await supabase.functions.invoke('generate-fake-nodes', { body: { topicId, count, language } });
    setBusy(false);
    if (error || !data?.created) {
      const code = (data?.error as string | undefined) ?? 'ai_failed';
      setStatus({ ok: false, msg: t(`admin.fake.error.${code}`, { defaultValue: t('admin.fake.error.ai_failed') }) });
      return;
    }
    setStatus({ ok: true, msg: t('admin.fake.created', { count: data.created }) });
    qc.invalidateQueries({ queryKey: ['fake-nodes', topicId] });
    qc.invalidateQueries();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-foreground min-w-0 break-words">{title} · {t('admin.fake.total', { count: nodes.length })}</h3>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          {t('admin.fake.visible')}
          <Switch checked={!hidden} onCheckedChange={() => updateSetting.mutate({ key: `hide_fake_nodes_${topicId}`, value: hidden ? 'false' : 'true' })} />
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted-foreground">{t('admin.fake.count')}
          <Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} className="w-24 mt-1" />
        </label>
        <Button onClick={generate} disabled={busy}>
          {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
          {t('admin.fake.generate')}
        </Button>
      </div>
      {status && <p role="status" className={`text-sm ${status.ok ? 'text-primary' : 'text-destructive'}`}>{status.msg}</p>}

      <div className="flex gap-2">
        <Textarea placeholder={t('admin.fake.manualPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} className="min-h-[60px]" />
        <Button size="icon" className="shrink-0" aria-label={t('admin.fake.add')} disabled={!text.trim() || create.isPending}
          onClick={() => { create.mutate({ topicId, opinionText: text.trim() }); setText(''); }}>
          {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        </Button>
      </div>

      {isLoading ? <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /> : (
        <ul className="space-y-2">
          {nodes.map((node, i) => (
            <li key={node.id} className="flex items-start gap-2 rounded-lg border border-border bg-card p-2 text-xs">
              <span className="shrink-0 text-muted-foreground">#{i + 1}</span>
              <p className="flex-1 min-w-0 break-words text-foreground">{node.opinion_text}</p>
              <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0" aria-label={t('admin.fake.delete')}
                onClick={() => { if (confirm(t('admin.fake.confirmDelete'))) remove.mutate({ id: node.id, topicId }); }}>
                <Trash2 className="w-3 h-3 text-destructive" />
              </Button>
            </li>
          ))}
          {nodes.length === 0 && <li className="text-sm text-muted-foreground">{t('admin.fake.empty')}</li>}
        </ul>
      )}
    </div>
  );
}
