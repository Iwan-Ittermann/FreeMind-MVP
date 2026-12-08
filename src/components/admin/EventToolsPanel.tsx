import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EventTextsEditor } from '@/components/admin/EventTextsEditor';
import { canBulkSend, EVENT_TOOLS, sortTemplateKeys, type EventToolsConfig } from '@/lib/admin/event-tools';

type Template = { key: string; subject: string; heading: string; body_md: string };
type Polarization = { wave: string; count: number; avgLeast: number; avgMost: number };
type Report = { id: string; title: string; report_date: string; body_md: string };
type Invoke = (payload: Record<string, unknown>) => Promise<{ ok: boolean; data: Record<string, unknown> | null }>;

const card = 'rounded-lg border border-border bg-card p-4 space-y-3 min-w-0';
const heading = 'text-sm font-semibold text-foreground';

/** Shared, role-authorized admin tools for one event in /admin/:slug. */
export function EventToolsPanel({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const cfg = EVENT_TOOLS[slug];
  const [msg, setMsg] = useState<string | null>(null);

  const invoke: Invoke = useCallback(async (payload) => {
    const { data, error } = await supabase.functions.invoke(cfg.fn, { body: payload });
    return { ok: !error && !!data?.ok, data: (data as Record<string, unknown>) ?? null };
  }, [cfg?.fn]);

  if (!cfg) return null;
  const flash = (text: string) => { setMsg(text); setTimeout(() => setMsg(null), 5000); };

  return (
    <div className="space-y-4">
      {msg && <div role="status" className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground">{msg}</div>}
      {cfg.eventTexts && (
        <EventTextsEditor
          scope={cfg.eventTexts.scope}
          hint={t(cfg.eventTexts.hintKey)}
          load={async () => ((await invoke({ action: 'get_event_texts' })).data?.values as Record<string, string>) ?? {}}
          save={async (values) => (await invoke({ action: 'save_event_texts', values })).ok}
        />
      )}
      {cfg.questionDate && <QuestionDate invoke={invoke} flash={flash} />}
      {cfg.templates && <Templates cfg={cfg} invoke={invoke} flash={flash} />}
      {cfg.singleTemplate && <SingleTemplate invoke={invoke} flash={flash} />}
      {cfg.endspurt && (
        <fieldset disabled aria-disabled className="opacity-50 pointer-events-none select-none">
          <p className="text-xs text-muted-foreground mb-1">{t('admin.tools.endspurtDisabled')}</p>
          <Endspurt invoke={invoke} />
        </fieldset>
      )}
      {cfg.importLegacy && <ImportLegacy invoke={invoke} flash={flash} />}
      {cfg.dailyReports && <DailyReports invoke={invoke} flash={flash} />}
      {cfg.polarization && <PolarizationTable invoke={invoke} />}
    </div>
  );
}

type Props = { invoke: Invoke; flash: (text: string) => void };

function TemplateFields({ tpl, onChange }: { tpl: Template; onChange: (tpl: Template) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <label className="block text-xs text-muted-foreground">{t('admin.tools.subject')}
        <Input value={tpl.subject} onChange={(e) => onChange({ ...tpl, subject: e.target.value })} />
      </label>
      <label className="block text-xs text-muted-foreground">{t('admin.tools.heading')}
        <Input value={tpl.heading} onChange={(e) => onChange({ ...tpl, heading: e.target.value })} />
      </label>
      <label className="block text-xs text-muted-foreground">{t('admin.tools.body')}
        <Textarea rows={10} className="font-mono text-xs" value={tpl.body_md} onChange={(e) => onChange({ ...tpl, body_md: e.target.value })} />
      </label>
    </div>
  );
}

function Templates({ cfg, invoke, flash }: Props & { cfg: EventToolsConfig }) {
  const { t } = useTranslation();
  const meta = cfg.templates!;
  const [templates, setTemplates] = useState<Template[]>([]);
  const [counts, setCounts] = useState<{ sent: Record<string, number>; opened: Record<string, number> }>({ sent: {}, opened: {} });
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [status, setStatus] = useState<{ key: string; error: boolean } | null>(null);

  const load = useCallback(async () => {
    const [tpl, cs] = await Promise.all([invoke({ action: 'get_templates' }), invoke({ action: 'campaign_stats' })]);
    setTemplates((tpl.data?.templates as Template[]) ?? []);
    setCounts({ sent: (cs.data?.counts as Record<string, number>) ?? {}, opened: (cs.data?.opens as Record<string, number>) ?? {} });
  }, [invoke]);
  useEffect(() => { load(); }, [load]);

  const byKey = new Map(templates.map((tpl) => [tpl.key, tpl]));
  const keys = sortTemplateKeys(templates.map((tpl) => tpl.key), meta);

  async function save(tpl: Template) {
    setSaving(tpl.key); setStatus(null);
    const res = await invoke({ action: 'save_template', key: tpl.key, subject: tpl.subject, heading: tpl.heading, body_md: tpl.body_md });
    setSaving(null); setStatus({ key: tpl.key, error: !res.ok });
  }

  async function sendAll(key: string, resend: boolean) {
    const label = meta[key]?.label ?? key;
    if (!confirm(t(resend ? 'admin.tools.confirmResendAll' : 'admin.tools.confirmSendAll', { label }))) return;
    const res = await invoke({ action: 'send_campaign_now', key, resend });
    if (!res.ok) { flash(t('admin.tools.sendError')); return; }
    const r = Array.isArray(res.data?.results) ? (res.data!.results as Array<{ sent: number; failed: number }>)[0] : null;
    flash(r ? t('admin.tools.sendResult', { label, sent: r.sent, failed: r.failed }) : t('admin.tools.sendTriggered', { label }));
    load();
  }

  return (
    <section className={card}>
      <h2 className={heading}>{t('admin.tools.templates')}</h2>
      {keys.length === 0 && <p className="text-sm text-muted-foreground">{t('admin.tools.noTemplates')}</p>}
      <div className="space-y-2">
        {keys.map((key) => {
          const tpl = byKey.get(key)!;
          const m = meta[key];
          const isOpen = open === key;
          return (
            <div key={key} className="rounded-md border border-border">
              <button type="button" onClick={() => setOpen(isOpen ? null : key)} aria-expanded={isOpen}
                className="w-full flex flex-wrap gap-x-3 gap-y-1 items-baseline px-3 py-2 text-left">
                <span className="text-sm font-medium text-foreground">{isOpen ? '▾' : '▸'} {m?.label ?? key}</span>
                <span className="text-xs text-muted-foreground flex-1 min-w-0 truncate">{tpl.subject}</span>
                <span className="text-xs text-muted-foreground">
                  {m?.trigger}{m?.campaign ? ` · ${t('admin.tools.sentOpened', { sent: counts.sent[key] ?? 0, opened: counts.opened[key] ?? 0 })}` : ''}
                </span>
              </button>
              {isOpen && (
                <div className="px-3 pb-3 space-y-2">
                  <TemplateFields tpl={tpl} onChange={(next) => { setStatus(null); setTemplates((prev) => prev.map((x) => (x.key === key ? next : x))); }} />
                  {m?.placeholders && <p className="text-xs text-muted-foreground">{t('admin.tools.placeholders')} <code>{m.placeholders}</code></p>}
                  <div className="flex flex-wrap gap-2 items-center">
                    <Button size="sm" disabled={saving !== null} onClick={() => save(tpl)}>{saving === key ? t('admin.tools.saving') : t('admin.tools.save')}</Button>
                    {canBulkSend(m) && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => sendAll(key, false)}>{t('admin.tools.sendAll')}</Button>
                        <Button size="sm" variant="outline" onClick={() => sendAll(key, true)}>{t('admin.tools.resendAll')}</Button>
                      </>
                    )}
                    {status?.key === key && (
                      <span role={status.error ? 'alert' : 'status'} className={status.error ? 'text-xs text-destructive' : 'text-xs text-primary'}>
                        {status.error ? t('admin.tools.saveError') : t('admin.tools.saved', { label: m?.label ?? key })}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SingleTemplate({ invoke }: Props) {
  const { t } = useTranslation();
  const [tpl, setTpl] = useState<Template | null>(null);
  const [status, setStatus] = useState<boolean | null>(null);
  useEffect(() => { invoke({ action: 'get_template' }).then((r) => setTpl((r.data?.template as Template) ?? null)); }, [invoke]);
  if (!tpl) return null;
  return (
    <section className={card}>
      <h2 className={heading}>{t('admin.tools.confirmTemplate')}</h2>
      <TemplateFields tpl={tpl} onChange={(next) => { setStatus(null); setTpl(next); }} />
      <div className="flex gap-2 items-center">
        <Button size="sm" onClick={async () => setStatus((await invoke({ action: 'save_template', subject: tpl.subject, heading: tpl.heading, body_md: tpl.body_md })).ok)}>{t('admin.tools.save')}</Button>
        {status !== null && <span role="status" className={status ? 'text-xs text-primary' : 'text-xs text-destructive'}>{status ? t('admin.tools.savedShort') : t('admin.tools.saveError')}</span>}
      </div>
    </section>
  );
}

function QuestionDate({ invoke, flash }: Props) {
  const { t } = useTranslation();
  const [question, setQuestion] = useState('');
  const [date, setDate] = useState('');
  useEffect(() => {
    invoke({ action: 'overview' }).then((r) => { setQuestion(String(r.data?.question ?? '')); setDate(String(r.data?.eventDate ?? '')); });
  }, [invoke]);
  return (
    <section className={card}>
      <h2 className={heading}>{t('admin.tools.questionDate')}</h2>
      <p className="text-xs text-muted-foreground">{t('admin.tools.textsHintGutefrage')}</p>
      <div className="flex flex-wrap gap-2">
        <Input className="flex-1 min-w-[220px]" aria-label={t('admin.tools.question')} value={question} onChange={(e) => setQuestion(e.target.value)} />
        <Button size="sm" onClick={async () => flash((await invoke({ action: 'set_question', value: question })).ok ? t('admin.tools.savedShort') : t('admin.tools.saveError'))}>{t('admin.tools.save')}</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input className="flex-1 min-w-[220px]" aria-label={t('admin.tools.date')} placeholder={t('admin.tools.datePlaceholder')} value={date} onChange={(e) => setDate(e.target.value)} />
        <Button size="sm" onClick={async () => flash((await invoke({ action: 'set_event_date', value: date })).ok ? t('admin.tools.savedShort') : t('admin.tools.saveError'))}>{t('admin.tools.save')}</Button>
      </div>
    </section>
  );
}

function Endspurt({ invoke }: { invoke: Invoke }) {
  const { t } = useTranslation();
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    invoke({ action: 'endspurt_segments' }).then((r) => {
      const tally: Record<string, number> = {};
      for (const seg of Object.values((r.data?.segments as Record<string, string>) ?? {})) tally[seg] = (tally[seg] ?? 0) + 1;
      setCounts(tally);
    });
  }, [invoke]);
  if (!counts) return null;
  return (
    <section className={card}>
      <h2 className={heading}>{t('admin.tools.endspurt')}</h2>
      <div className="flex flex-wrap gap-2">
        {['understanding', 'reply', 'start-chat', 'opinion'].map((seg) => (
          <span key={seg} className="rounded-md border border-border px-2 py-1 text-xs text-foreground">{t(`admin.tools.segment.${seg}`)}: {counts[seg] ?? 0}</span>
        ))}
      </div>
    </section>
  );
}

function ImportLegacy({ invoke, flash }: Props) {
  const { t } = useTranslation();
  return (
    <section className={card}>
      <h2 className={heading}>{t('admin.tools.importLegacy')}</h2>
      <Button size="sm" variant="outline" onClick={async () => {
        const fromDate = prompt(t('admin.tools.importPrompt'), '2026-09-01');
        if (!fromDate || !/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) return;
        const r = await invoke({ action: 'import_legacy', fromDate });
        flash(r.ok ? t('admin.tools.imported', { count: Number(r.data?.imported ?? 0) }) : t('admin.tools.importError'));
      }}>{t('admin.tools.importButton')}</Button>
    </section>
  );
}

function DailyReports({ invoke, flash }: Props) {
  const { t } = useTranslation();
  const [reports, setReports] = useState<Report[]>([]);
  const [optIns, setOptIns] = useState(0);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const [rp, oi] = await Promise.all([invoke({ action: 'list_reports' }), invoke({ action: 'report_opt_ins' })]);
    setReports((rp.data?.reports as Report[]) ?? []);
    setOptIns(Number(oi.data?.optIns ?? 0));
  }, [invoke]);
  useEffect(() => { load(); }, [load]);

  async function report(date?: string) {
    if (!confirm(t('admin.tools.confirmReport', { date: date ?? '' }))) return;
    setBusy(true);
    const r = await invoke({ action: 'generate_report', send: false, date });
    setBusy(false);
    flash(r.ok ? t('admin.tools.reportDone', { date: String(r.data?.date ?? '') }) : t('admin.tools.reportError'));
    load();
  }
  async function brief(opts: { resend?: boolean; date?: string; preview?: boolean }) {
    if (!opts.preview && !confirm(t('admin.tools.confirmBrief', { count: optIns, date: opts.date ?? '' }))) return;
    setBusy(true);
    const r = await invoke({ action: 'send_daily_brief', ...opts });
    setBusy(false);
    if (!r.ok) { flash(t('admin.tools.briefError')); return; }
    if (opts.preview) { alert(String(r.data?.body ?? '')); return; }
    flash(t('admin.tools.sendResult', { label: String(r.data?.date ?? ''), sent: Number(r.data?.sent ?? 0), failed: Number(r.data?.failed ?? 0) }));
  }

  return (
    <section className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={heading}>{t('admin.tools.reports')}</h2>
        <span className="text-xs text-muted-foreground">{t('admin.tools.subscribers', { count: optIns })}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => report()}>{t('admin.tools.generateToday')}</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => brief({ preview: true })}>{t('admin.tools.previewBrief')}</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => brief({})}>{t('admin.tools.sendBrief')}</Button>
      </div>
      <div className="space-y-2">
        {reports.map((r) => (
          <div key={r.id} className="rounded-md border border-border p-3 space-y-2">
            <div className="flex justify-between gap-2"><strong className="text-sm text-foreground">{r.title}</strong><span className="text-xs text-muted-foreground">{r.report_date}</span></div>
            <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-6">{r.body_md}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={busy} onClick={() => report(r.report_date)}>{t('admin.tools.regenerate')}</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => brief({ resend: true, date: r.report_date })}>{t('admin.tools.resendBrief')}</Button>
            </div>
          </div>
        ))}
        {reports.length === 0 && <p className="text-sm text-muted-foreground">{t('admin.tools.noReports')}</p>}
      </div>
    </section>
  );
}

function PolarizationTable({ invoke }: { invoke: Invoke }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Polarization[]>([]);
  useEffect(() => { invoke({ action: 'polarization_stats' }).then((r) => setRows((r.data?.polarization as Polarization[]) ?? [])); }, [invoke]);
  return (
    <section className={`${card} overflow-x-auto`}>
      <h2 className={heading}>{t('admin.tools.polarization')}</h2>
      <table className="w-full text-sm text-foreground">
        <thead><tr className="text-left text-xs text-muted-foreground">
          <th className="p-2">{t('admin.tools.wave')}</th><th className="p-2">{t('admin.tools.answers')}</th>
          <th className="p-2">{t('admin.tools.outGroup')}</th><th className="p-2">{t('admin.tools.inGroup')}</th>
        </tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.wave} className="border-t border-border">
              <td className="p-2">{t(p.wave === 'pre' ? 'admin.tools.wavePre' : 'admin.tools.wavePost')}</td>
              <td className="p-2">{p.count}</td><td className="p-2">{p.avgLeast}</td><td className="p-2">{p.avgMost}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="p-2 text-muted-foreground">{t('admin.tools.noAnswers')}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
