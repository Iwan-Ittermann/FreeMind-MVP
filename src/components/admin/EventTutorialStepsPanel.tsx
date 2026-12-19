import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTutorialSteps, type TutorialStepRow, type TutorialHighlight } from '@/hooks/useTutorialSteps';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

function Editor({ slug, initial }: { slug: string; initial: TutorialStepRow[] }) {
  const { t } = useTranslation();
  const { save, reset } = useTutorialSteps(slug);
  const [rows, setRows] = useState(initial);
  const dirtyRows = rows.filter(row => {
    const original = initial.find(other => other.sort_order === row.sort_order);
    return !original || ['text', 'text_en', 'highlight', 'is_active'].some(field => row[field] !== original[field]);
  });
  const update = (index: number, patch: Partial<TutorialStepRow>) => setRows(prev => prev.map((row, i) => i === index ? { ...row, ...patch } : row));
  return <div className="space-y-4">
    {rows.map((row, index) => <div key={row.sort_order} className="rounded-lg border border-border p-4 space-y-3">
      <div className="flex items-center justify-between gap-3"><span>{t('admin.tutorial.step', { number: index + 1 })}</span><Switch aria-label={t('admin.tutorial.stepActive', { number: index + 1 })} checked={row.is_active} onCheckedChange={is_active => update(index, { is_active })} /></div>
      <Label htmlFor={`tour-de-${index}`}>{t('admin.tutorial.textDe')}</Label>
      <Textarea id={`tour-de-${index}`} value={row.text} onChange={e => update(index, { text: e.target.value })} />
      <Label htmlFor={`tour-en-${index}`}>{t('admin.tutorial.textEn')}</Label>
      <Textarea id={`tour-en-${index}`} value={row.text_en ?? ''} onChange={e => update(index, { text_en: e.target.value })} />
      <Label>{t('admin.tutorialSteps.highlight')}</Label>
      <Select value={row.highlight} onValueChange={highlight => update(index, { highlight: highlight as TutorialHighlight })}>
        <SelectTrigger aria-label={t('admin.tutorial.stepHighlight', { number: index + 1 })}><SelectValue /></SelectTrigger>
        <SelectContent>{(['none','difference','chat'] as const).map(value => <SelectItem key={value} value={value}>{t(`admin.tutorialSteps.highlight${value === 'none' ? 'None' : value === 'difference' ? 'Difference' : 'Chat'}`)}</SelectItem>)}</SelectContent>
      </Select>
      {row.event_slug === slug && <Button variant="outline" disabled={reset.isPending} onClick={async () => { try { await reset.mutateAsync(row.sort_order); toast.success(t('admin.tutorial.saved')); } catch { toast.error(t('admin.tutorial.saveError')); } }}>{t('admin.tutorial.reset')}</Button>}
    </div>)}
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => setRows(prev => [...prev, { event_slug: slug, text: '', text_en: '', highlight: 'none', is_active: true, sort_order: Math.max(0,...prev.map(row => row.sort_order)) + 10 }])}>{t('admin.tutorialSteps.add')}</Button>
      <Button disabled={save.isPending || dirtyRows.length === 0 || dirtyRows.some(row => row.is_active && (!row.text.trim() || !row.text_en?.trim()))} onClick={async () => { try { await save.mutateAsync(dirtyRows); toast.success(t('admin.tutorial.saved')); } catch { toast.error(t('admin.tutorial.saveError')); } }}>{t('admin.tutorial.save')}</Button>
    </div>
    <p className="text-xs text-muted-foreground">{t('admin.tutorial.bothLanguages')}</p>
  </div>;
}
export function EventTutorialStepsPanel({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { rows, isLoading, error } = useTutorialSteps(slug);
  return <Card><CardHeader><CardTitle>{t('admin.tutorial.graphTitle')}</CardTitle><p className="text-sm text-muted-foreground">{t('admin.tutorial.eventOnly', { slug })}</p></CardHeader><CardContent>
    {error ? <p role="alert">{t('admin.tutorial.loadError')}</p> : isLoading ? <p>{t('admin.tutorial.loading')}</p> : <Editor key={`${slug}-${JSON.stringify(rows)}`} slug={slug} initial={rows} />}
  </CardContent></Card>;
}
