import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { EventConfig, EventPhase } from '@/config/events/types';
import { EVENT_PHASES, eventControlNotice } from '@/lib/admin/event-control';

/** Phase and date switch for a dashboard-created event; registry events are steered in code. */
export function EventControlPanel({ event }: { event: EventConfig }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<EventPhase>(event.phase ?? 'draft');
  const [startsAt, setStartsAt] = useState(event.timeline.startsAt ?? '');
  const [endsAt, setEndsAt] = useState(event.timeline.endsAt ?? '');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const notice = eventControlNotice(phase, startsAt, endsAt, new Date().toISOString().slice(0, 10));
  const dirty = phase !== (event.phase ?? 'draft') || startsAt !== (event.timeline.startsAt ?? '') || endsAt !== (event.timeline.endsAt ?? '');
  const canSave = dirty && !saving && notice !== 'datesInvalid';

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true); setStatus(null);
    const { data, error } = await supabase.from('events')
      .update({ phase, starts_at: startsAt || null, ends_at: endsAt || null })
      .eq('slug', event.slug).select('slug');
    setSaving(false);
    if (error || !data?.length) { setStatus({ ok: false, text: t('admin.eventControl.saveError') }); return; }
    setStatus({ ok: true, text: t('admin.eventControl.saved') });
    await qc.invalidateQueries({ queryKey: ['all-events'] });
  };

  const change = () => setStatus(null);

  return (
    <form onSubmit={save} aria-label={t('admin.eventControl.title')} className="mb-4 rounded-lg border border-border bg-card p-3 space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1 min-w-0">
          <Label htmlFor="ev-phase">{t('admin.eventControl.phase')}</Label>
          <select
            id="ev-phase"
            value={phase}
            onChange={(e) => { setPhase(e.target.value as EventPhase); change(); }}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {EVENT_PHASES.map((p) => <option key={p} value={p}>{t(`admin.eventControl.phases.${p}`)}</option>)}
          </select>
        </div>
        <div className="space-y-1"><Label htmlFor="ev-ctl-start">{t('admin.events.startsAt')}</Label><Input id="ev-ctl-start" type="date" value={startsAt} onChange={(e) => { setStartsAt(e.target.value); change(); }} /></div>
        <div className="space-y-1"><Label htmlFor="ev-ctl-end">{t('admin.events.endsAt')}</Label><Input id="ev-ctl-end" type="date" value={endsAt} onChange={(e) => { setEndsAt(e.target.value); change(); }} /></div>
        <Button type="submit" disabled={!canSave}>{saving ? t('admin.events.saving') : t('admin.eventControl.save')}</Button>
      </div>
      <p className="text-xs text-muted-foreground">{t(`admin.eventControl.hints.${phase}`)}</p>
      {notice && <p role="alert" className="text-xs text-destructive">{t(`admin.eventControl.notices.${notice}`)}</p>}
      {status && <p role={status.ok ? 'status' : 'alert'} className={`text-sm ${status.ok ? 'text-primary' : 'text-destructive'}`}>{status.ok ? '✓ ' : ''}{status.text}</p>}
    </form>
  );
}
