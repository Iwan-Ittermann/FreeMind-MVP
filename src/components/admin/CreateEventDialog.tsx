import { THEME_NAMES } from '@/themes/resolve';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { validateSlug } from '@/config/events/db-events';

const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Master-dashboard dialog that stores a new event in the events table. */
export function CreateEventDialog({ existing, prefillTitle, triggerLabel }: { existing: string[]; prefillTitle?: string; triggerLabel?: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [theme, setTheme] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const slugError = slug ? validateSlug(slug, existing) : null;
  const canSave = title.trim() && question.trim() && slug && !slugError && !saving && (!startsAt || !endsAt || endsAt >= startsAt);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true); setStatus(null);
    const { error } = await supabase.rpc('create_event_with_question', {
      p_slug: slug, p_title: title.trim(), p_question: question.trim(), p_starts_at: startsAt || null, p_ends_at: endsAt || null,
    });
    if (!error) {
      const { error: themeError } = await supabase.from('app_settings').upsert({ key: `${slug}_theme`, value: theme }, { onConflict: 'key' });
      if (themeError) { setSaving(false); setStatus({ ok: false, text: t('admin.events.createdThemeFailed') }); await qc.invalidateQueries({ queryKey: ['all-events'] }); return; }
    }
    setSaving(false);
    if (error) { setStatus({ ok: false, text: error.code === '23505' ? t('admin.events.slugTaken') : t('admin.events.createError') }); return; }
    setStatus({ ok: true, text: t('admin.events.created', { title: title.trim() }) });
    await qc.invalidateQueries({ queryKey: ['all-events'] });
    setTitle(''); setQuestion(''); setSlug(''); setSlugTouched(false); setStartsAt(''); setEndsAt(''); setTheme('');
  };

  return (
    <Dialog open={open} onOpenChange={(o) => {
      setOpen(o);
      if (!o) setStatus(null);
      // Opened from a finished vote: start with the winning question as title.
      if (o && prefillTitle && !title) { const next = prefillTitle.slice(0, 120); setTitle(next); setQuestion(prefillTitle.slice(0, 500)); if (!slugTouched) setSlug(toSlug(next)); }
    }}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus className="w-4 h-4 mr-1" />{triggerLabel ?? t('admin.events.create')}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{t('admin.events.createTitle')}</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="ev-title">{t('admin.events.title')}</Label>
            <Input id="ev-title" value={title} maxLength={120} onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(toSlug(e.target.value)); setStatus(null); }} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ev-question">{t('admin.events.question')}</Label>
            <Input id="ev-question" value={question} required maxLength={500} onChange={(e) => { setQuestion(e.target.value); setStatus(null); }} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ev-slug">{t('admin.events.slug')}</Label>
            <Input id="ev-slug" value={slug} maxLength={40} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); setStatus(null); }} />
            {slugError && <p className="text-xs text-destructive">{t(`admin.events.${slugError}`)}</p>}
            {slug && !slugError && <p className="text-xs text-muted-foreground">/{slug}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="ev-theme">{t('admin.theme.theme')}</Label>
            <select id="ev-theme" value={theme} onChange={(e) => setTheme(e.target.value)} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
              <option value="">{t('admin.theme.inherit')}</option>
              {THEME_NAMES.map((name) => <option key={name} value={name}>{name === 'nebula' ? 'Nebula' : name === 'signal' ? 'Signal' : 'Gradient'}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label htmlFor="ev-start">{t('admin.events.startsAt')}</Label><Input id="ev-start" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="ev-end">{t('admin.events.endsAt')}</Label><Input id="ev-end" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></div>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Button type="submit" disabled={!canSave}>{saving ? t('admin.events.saving') : t('admin.events.save')}</Button>
            {status && <p role={status.ok ? 'status' : 'alert'} className={`text-sm ${status.ok ? 'text-primary' : 'text-destructive'}`}>{status.ok ? '✓ ' : ''}{status.text}</p>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
