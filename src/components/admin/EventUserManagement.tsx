import { Fragment, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ban, ChevronDown, ChevronRight, Eye, EyeOff, KeyRound, Loader2, Mail, Send, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { resendContactMessage } from '@/lib/event-join';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  LEGACY_USER_MANAGEMENT,
  signupAccessId,
  resendRequest,
  type BanRow,
  type ContactChannelInfo,
  type EventParticipantRow,
  type EventSendRow,
  type EventSignupRow,
} from '@/lib/admin/user-management';

interface Props {
  slug: string;
  signups: EventSignupRow[];
  participants: EventParticipantRow[];
  sends: EventSendRow[];
  channels: Map<string, ContactChannelInfo>;
  onRefresh: () => Promise<unknown>;
}

interface LegacyData {
  bans: BanRow[];
  mailMatrix: Record<string, Record<string, string>>;
}

const fmt = (iso: string | null, locale: string) => iso
  ? new Date(iso).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })
  : '—';

function MailMark({ status, label }: { status?: string; label: (status: string) => string }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  const mark = status === 'opened' ? '✓✓' : status === 'sent' ? '✓' : status === 'pending' ? '⋯' : '✕';
  return <span className={status === 'pending' ? 'text-muted-foreground' : status === 'sent' || status === 'opened' ? 'text-primary' : 'text-destructive'} title={label(status)}>{mark}</span>;
}

/** Shared participant and mail administration for historic and dashboard-created events. */
export function EventUserManagement({ slug, signups, participants, sends, channels, onRefresh }: Props) {
  const { t, i18n } = useTranslation();
  const config = LEGACY_USER_MANAGEMENT[slug];
  const [filter, setFilter] = useState('');
  const [showTest, setShowTest] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [resendChoice, setResendChoice] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showPassphrases, setShowPassphrases] = useState(false);
  const [ipMap, setIpMap] = useState<Record<string, string | null> | null>(null);
  const [ipPromptOpen, setIpPromptOpen] = useState(false);
  const [ipPassword, setIpPassword] = useState('');

  const { data: legacy, refetch: refetchLegacy } = useQuery<LegacyData>({
    queryKey: ['event-user-management', slug],
    enabled: !!config,
    queryFn: async () => {
      if (!config) return { bans: [], mailMatrix: {} };
      const invoke = (action: string) => supabase.functions.invoke(config.functionName, { body: { action } });
      const [banResult, matrixResult] = await Promise.all([
        invoke('list_bans'),
        config.hasMailMatrix ? invoke('email_matrix') : Promise.resolve(null),
      ]);
      if (banResult.error || !banResult.data?.ok) throw banResult.error ?? new Error('list_bans failed');
      return {
        bans: banResult.data.bans ?? [],
        mailMatrix: matrixResult?.data?.matrix ?? {},
      };
    },
  });

  const participantIds = useMemo(() => new Set(participants.map((p) => p.signup_id)), [participants]);
  const mailCounts = useMemo(() => {
    const result = new Map<string, number>();
    for (const send of sends) result.set(send.signup_id, (result.get(send.signup_id) ?? 0) + 1);
    return result;
  }, [sends]);

  const rows = useMemo(() => {
    const query = filter.trim().toLowerCase();
    return signups
      .filter((row) => {
        if (!showTest && row.is_test) return false;
        const id = signupAccessId(row).toLowerCase();
        return !query || (row.email ?? '').toLowerCase().includes(query) || id.includes(query);
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [signups, filter, showTest]);

  const confirmed = signups.filter((row) => !row.is_test && row.confirmed_at).length;
  const realSignups = signups.filter((row) => !row.is_test).length;
  const realParticipants = signups.filter((row) => !row.is_test && participantIds.has(signupAccessId(row))).length;

  async function refresh() {
    await onRefresh();
    if (config) await refetchLegacy();
  }

  function actionResult(data: Record<string, unknown> | null, identifier: string) {
    if (!data?.ok) return { ok: false, text: t('admin.userManagement.actionError', { identifier }) };
    if (data.skipped === 'already_confirmed') return { ok: true, text: t('admin.userManagement.alreadyConfirmed', { identifier }) };
    if (data.skipped === 'no_passphrase' || data.skipped === 'not_confirmed') return { ok: false, text: t('admin.userManagement.noPassphrase', { identifier }) };
    if (data.deleted) return { ok: true, text: t('admin.userManagement.deleted', { identifier }) };
    if (data.banned) return { ok: true, text: t('admin.userManagement.banned', { identifier }) };
    return { ok: true, text: t('admin.userManagement.mailSent', { identifier }) };
  }

  async function legacyAction(row: EventSignupRow, action: string, extra: Record<string, unknown> = {}) {
    if (!config) return { ok: false, text: t('admin.userManagement.actionError', { identifier: row.id }) };
    const { data, error } = await supabase.functions.invoke(config.functionName, {
      body: { action, signupId: signupAccessId(row), ...extra },
    });
    if (error) return { ok: false, text: t('admin.userManagement.actionError', { identifier: row.email ?? row.id }) };
    return actionResult(data, row.email ?? t('admin.eventAdmin.noEmail'));
  }

  async function resend(row: EventSignupRow) {
    const identifier = row.email ?? t('admin.eventAdmin.noEmail');
    const native = row.legacy_table === 'native';
    const choice = resendChoice[row.id];
    if (!native && !choice) return;
    if (!window.confirm(t('admin.userManagement.resendConfirm', { identifier }))) return;
    setBusyId(row.id);
    setMessage(null);
    if (native) {
      const status = await resendContactMessage(row.id);
      setMessage(status === 'ok'
        ? { ok: true, text: t('admin.userManagement.mailSent', { identifier }) }
        : { ok: false, text: t(`admin.userManagement.nativeStatus.${status}`, { identifier }) });
    } else {
      const request = resendRequest(choice);
      setMessage(await legacyAction(row, request.action, request.extra ?? {}));
    }
    setBusyId(null);
    await refresh();
  }

  async function remove(row: EventSignupRow) {
    const identifier = row.email ?? t('admin.eventAdmin.noEmail');
    if (!window.confirm(t('admin.userManagement.deleteConfirm', { identifier }))) return;
    setBusyId(row.id);
    setMessage(null);
    if (row.legacy_table === 'native') {
      const { data, error } = await supabase.functions.invoke('event-user-admin', {
        body: { action: 'delete_signup', eventSlug: slug, signupId: row.id },
      });
      setMessage(error || !data?.ok
        ? { ok: false, text: t('admin.userManagement.actionError', { identifier }) }
        : { ok: true, text: t('admin.userManagement.deleted', { identifier }) });
    } else {
      setMessage(await legacyAction(row, 'delete_signup'));
    }
    setBusyId(null);
    await refresh();
  }

  async function ban(row: EventSignupRow) {
    if (!config || !row.email) return;
    const reason = window.prompt(t('admin.userManagement.banReason', { identifier: row.email })) ?? '';
    if (!window.confirm(t('admin.userManagement.banConfirm', { identifier: row.email }))) return;
    setBusyId(row.id);
    setMessage(await legacyAction(row, config.banAction, { reason }));
    setBusyId(null);
    await refresh();
  }

  async function unban(email: string) {
    if (!config || !window.confirm(t('admin.userManagement.unbanConfirm', { identifier: email }))) return;
    setBusyId(email);
    const { data, error } = await supabase.functions.invoke(config.functionName, { body: { action: 'unban_email', email } });
    setMessage(error || !data?.ok
      ? { ok: false, text: t('admin.userManagement.actionError', { identifier: email }) }
      : { ok: true, text: t('admin.userManagement.unbanned', { identifier: email }) });
    setBusyId(null);
    await refresh();
  }

  async function revealIps(event: React.FormEvent) {
    event.preventDefault();
    if (!config) return;
    setBusyId('ips');
    const { data, error } = await supabase.functions.invoke(config.functionName, {
      body: { action: 'reveal_ips', ipPassword },
    });
    setBusyId(null);
    if (error || !data?.ok) {
      setMessage({ ok: false, text: t('admin.userManagement.ipError') });
      return;
    }
    setIpMap(data.ips ?? {});
    setIpPromptOpen(false);
    setIpPassword('');
    setMessage(null);
  }

  const mailStatus = (status: string) => t(`admin.userManagement.status.${status}`, { defaultValue: status });
  const columnCount = 8 + (config?.hasPassphrases ? 1 : 0) + (config?.hasIpReveal ? 1 : 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          [t('admin.events.signups'), realSignups],
          [t('admin.events.confirmed'), confirmed],
          [t('admin.events.participants'), realParticipants],
          [t('admin.userManagement.bans'), config ? legacy?.bans.length ?? 0 : '—'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-card p-3">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="text-xl font-semibold text-foreground">{value}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={t('admin.userManagement.search')} className="w-full sm:max-w-xs" />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={showTest} onChange={(event) => setShowTest(event.target.checked)} />
          {t('admin.eventAdmin.showTest')}
        </label>
        <span className="text-sm text-muted-foreground">{rows.length}</span>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {config?.hasPassphrases && (
            <Button type="button" size="sm" variant="outline" onClick={() => setShowPassphrases((value) => !value)}>
              <KeyRound className="mr-1 h-4 w-4" />{showPassphrases ? t('admin.userManagement.hidePassphrases') : t('admin.userManagement.showPassphrases')}
            </Button>
          )}
          {config?.hasIpReveal && (
            <Button type="button" size="sm" variant="outline" onClick={() => ipMap ? setIpMap(null) : setIpPromptOpen(true)}>
              {ipMap ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
              {ipMap ? t('admin.userManagement.hideIps') : t('admin.userManagement.showIps')}
            </Button>
          )}
        </div>
      </div>

      {ipPromptOpen && (
        <form onSubmit={revealIps} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
          <Input type="password" autoFocus value={ipPassword} onChange={(event) => setIpPassword(event.target.value)} placeholder={t('admin.userManagement.ipPassword')} className="max-w-xs" />
          <Button type="submit" size="sm" disabled={busyId === 'ips' || !ipPassword}>{t('admin.userManagement.showIps')}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => { setIpPromptOpen(false); setIpPassword(''); }}>{t('admin.userManagement.cancel')}</Button>
        </form>
      )}

      {message && <p role={message.ok ? 'status' : 'alert'} aria-live="polite" className={`rounded-lg border border-border bg-card p-3 text-sm ${message.ok ? 'text-primary' : 'text-destructive'}`}>{message.text}</p>}

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th className="w-10 p-2"><span className="sr-only">{t('admin.userManagement.details')}</span></th>
              <th className="p-2 text-left">{t('admin.eventAdmin.email')}</th>
              <th className="p-2 text-left">{t('admin.eventAdmin.signedUp')}</th>
              <th className="p-2 text-left">{t('admin.events.confirmed')}</th>
              <th className="p-2 text-left">{t('admin.events.participants')}</th>
              <th className="p-2 text-right">{t('admin.eventAdmin.mailCount')}</th>
              <th className="p-2 text-left">{t('admin.eventAdmin.channel')}</th>
              {config?.hasPassphrases && <th className="p-2 text-left">{t('admin.userManagement.passphrase')}</th>}
              {config?.hasIpReveal && <th className="p-2 text-left">{t('admin.userManagement.ip')}</th>}
              <th className="p-2 text-left">{t('admin.userManagement.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const id = signupAccessId(row);
              const identifier = row.email?.split('#')[0] ?? t('admin.eventAdmin.noEmail');
              const native = row.legacy_table === 'native';
              const channel = channels.get(row.id);
              const matrix = legacy?.mailMatrix[id] ?? {};
              const mailCount = config?.hasMailMatrix ? Object.keys(matrix).length : mailCounts.get(id) ?? 0;
              const isBusy = busyId === row.id;
              const isExpanded = expanded === row.id;
              return (
                <Fragment key={row.id}>
                  <tr className="border-t border-border text-foreground">
                    <td className="p-2">
                      <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExpanded(isExpanded ? null : row.id)} aria-label={t('admin.userManagement.details')} aria-expanded={isExpanded}>
                        {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </Button>
                    </td>
                    <td className="max-w-64 p-2 break-all">{identifier}{row.is_test ? <span className="ml-1 text-xs text-muted-foreground">· {t('admin.userManagement.testBadge')}</span> : null}</td>
                    <td className="whitespace-nowrap p-2">{fmt(row.created_at, i18n.language)}</td>
                    <td className="whitespace-nowrap p-2">{fmt(row.confirmed_at, i18n.language)}</td>
                    <td className="p-2">{participantIds.has(id) ? '✓' : '—'}</td>
                    <td className="p-2 text-right">{mailCount}</td>
                    <td className="whitespace-nowrap p-2">
                      {channel ? <span>{t(`eventJoin.kind.${channel.kind}`)} {channel.confirmed ? '✓' : `· ${t('admin.eventAdmin.unconfirmed')}`}</span> : <span className="text-muted-foreground">—</span>}
                    </td>
                    {config?.hasPassphrases && <td className="p-2 font-mono text-xs">{showPassphrases ? row.passphrase ?? '—' : '••••'}</td>}
                    {config?.hasIpReveal && <td className="p-2 font-mono text-xs">{ipMap ? ipMap[id] ?? '—' : '••••'}</td>}
                    <td className="p-2">
                      <div className="flex min-w-64 flex-wrap items-center gap-1">
                        {!native && config && (
                          <>
                            <select aria-label={t('admin.userManagement.chooseMail')} value={resendChoice[row.id] ?? ''} onChange={(event) => setResendChoice((previous) => ({ ...previous, [row.id]: event.target.value }))} className="h-8 max-w-44 rounded-md border border-input bg-background px-2 text-xs text-foreground">
                              <option value="">{t('admin.userManagement.chooseMail')}</option>
                              {config.resendOptions.map((option) => <option key={option.key} value={option.key}>{t(option.labelKey)}</option>)}
                            </select>
                            <Button type="button" size="sm" variant="outline" disabled={isBusy || !resendChoice[row.id]} onClick={() => resend(row)}><Send className="h-3 w-3" /><span className="sr-only">{t('admin.userManagement.send')}</span></Button>
                          </>
                        )}
                        {native && channel && (
                          <Button type="button" size="sm" variant="outline" disabled={isBusy} onClick={() => resend(row)}>
                            {isBusy ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Mail className="mr-1 h-3 w-3" />}
                            {channel.confirmed ? t('admin.userManagement.sendAccess') : t('admin.eventAdmin.resend')}
                          </Button>
                        )}
                        <Button type="button" size="sm" variant="ghost" disabled={isBusy} onClick={() => remove(row)} title={t('admin.userManagement.delete')} aria-label={t('admin.userManagement.delete')} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        {!native && row.email && <Button type="button" size="sm" variant="ghost" disabled={isBusy} onClick={() => ban(row)} title={t('admin.userManagement.ban')} aria-label={t('admin.userManagement.ban')}><Ban className="h-4 w-4" /></Button>}
                      </div>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="border-t border-border bg-muted/30">
                      <td colSpan={columnCount} className="p-3">
                        <div className="text-xs text-muted-foreground">{t('admin.userManagement.signupId')}: <span className="font-mono">{id}</span></div>
                        {Object.keys(matrix).length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {Object.entries(matrix).sort(([a], [b]) => a.localeCompare(b)).map(([key, status]) => (
                              <span key={key} className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1 text-xs" title={key}>
                                <span className="max-w-72 truncate">{key}</span><MailMark status={status} label={mailStatus} />
                              </span>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-xs text-muted-foreground">{t('admin.userManagement.noMailDetails')}</p>}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={columnCount} className="p-6 text-center text-muted-foreground">{t('admin.userManagement.noSignups')}</td></tr>}
          </tbody>
        </table>
      </div>

      {config && (legacy?.bans.length ?? 0) > 0 && (
        <section className="space-y-2">
          <h3 className="font-semibold text-foreground">{t('admin.userManagement.bannedEmails')}</h3>
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted text-muted-foreground"><tr><th className="p-2 text-left">{t('admin.eventAdmin.email')}</th><th className="p-2 text-left">{t('admin.userManagement.bannedAt')}</th><th className="p-2 text-left">{t('admin.userManagement.reason')}</th><th className="p-2 text-left">{t('admin.userManagement.actions')}</th></tr></thead>
              <tbody>{legacy?.bans.map((banRow) => (
                <tr key={banRow.email} className="border-t border-border text-foreground">
                  <td className="p-2 break-all">{banRow.email}</td><td className="p-2 whitespace-nowrap">{fmt(banRow.banned_at, i18n.language)}</td><td className="p-2">{banRow.reason ?? '—'}</td>
                  <td className="p-2"><Button type="button" size="sm" variant="outline" disabled={busyId === banRow.email} onClick={() => unban(banRow.email)}>{t('admin.userManagement.unban')}</Button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
