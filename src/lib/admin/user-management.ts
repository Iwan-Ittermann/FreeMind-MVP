export interface EventSignupRow {
  id: string;
  legacy_id: string;
  legacy_table: string;
  event_slug: string;
  email: string | null;
  created_at: string;
  confirmed_at: string | null;
  is_test: boolean;
  passphrase: string | null;
}

export interface EventParticipantRow { event_slug: string; signup_id: string }
export interface EventSendRow { event_slug: string; signup_id: string; campaign_key: string; opened_at: string | null }
export interface ContactChannelInfo { kind: string; confirmed: boolean }
export interface BanRow { email: string; banned_at: string; reason: string | null }

/** Historic APIs and campaign/membership rows use legacy_id; native events use id. */
export function signupAccessId(row: Pick<EventSignupRow, 'id' | 'legacy_id' | 'legacy_table'>): string {
  return row.legacy_table === 'native' ? row.id : row.legacy_id;
}

export interface ResendOption { key: string; labelKey: string }

const shared = (key: string) => `admin.userManagement.mail.${key}`;

const MAIN_RESEND: ResendOption[] = [
  { key: 'resend_signup', labelKey: shared('confirmation') },
  { key: 'resend_welcome', labelKey: shared('welcome') },
  { key: 'resend_passphrase', labelKey: shared('passphrase') },
  { key: 'campaign-soft-launch', labelKey: shared('softLaunch') },
  { key: 'campaign-start', labelKey: shared('start') },
  { key: 'campaign-final-day', labelKey: shared('finalDay') },
  { key: 'campaign-sogehts', labelKey: shared('howItWorks') },
];

const WEDIUM_RESEND: ResendOption[] = [
  { key: 'resend_signup', labelKey: shared('confirmation') },
  { key: 'resend_welcome', labelKey: shared('welcome') },
  { key: 'resend_passphrase', labelKey: shared('passphrase') },
  { key: 'campaign-wedium-sogehts', labelKey: shared('howItWorks') },
  { key: 'campaign-wedium-softlaunch', labelKey: shared('softLaunch') },
  { key: 'campaign-wedium-start', labelKey: shared('start') },
  { key: 'campaign-wedium-access', labelKey: shared('oneClickAccess') },
  { key: 'campaign-wedium-result', labelKey: shared('result') },
  { key: 'wedium-nudge-opinion', labelKey: shared('nudgeOpinion') },
  { key: 'wedium-nudge-rate', labelKey: shared('nudgeRate') },
  { key: 'wedium-nudge-chat', labelKey: shared('nudgeChat') },
  { key: 'wedium-reply-reminder', labelKey: shared('replyReminder') },
  { key: 'campaign-wedium-endspurt', labelKey: shared('endspurt') },
];

export interface LegacyUserManagementConfig {
  functionName: 'admin2-overview' | 'admin3-overview' | 'gutefrage-admin';
  resendOptions: ResendOption[];
  banAction: 'ban_email' | 'ban_signup';
  hasMailMatrix: boolean;
  hasPassphrases: boolean;
  hasIpReveal: boolean;
}

export const LEGACY_USER_MANAGEMENT: Record<string, LegacyUserManagementConfig> = {
  berlin: {
    functionName: 'admin2-overview', resendOptions: MAIN_RESEND, banAction: 'ban_email',
    hasMailMatrix: true, hasPassphrases: true, hasIpReveal: true,
  },
  wedium: {
    functionName: 'admin3-overview', resendOptions: WEDIUM_RESEND, banAction: 'ban_email',
    hasMailMatrix: true, hasPassphrases: true, hasIpReveal: true,
  },
  gutefrage: {
    functionName: 'gutefrage-admin',
    resendOptions: [{ key: 'resend_confirm', labelKey: shared('confirmation') }],
    banAction: 'ban_signup', hasMailMatrix: false, hasPassphrases: false, hasIpReveal: false,
  },
};

export function resendRequest(optionKey: string): { action: string; extra?: { key: string } } {
  if (optionKey.startsWith('resend_')) return { action: optionKey };
  return { action: 'resend_campaign', extra: { key: optionKey } };
}
