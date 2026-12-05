/// <reference types="npm:@types/react@18.3.1" />
import type { ComponentType } from 'npm:react@18.3.1'
import { template as signupConfirm } from './signup-confirm.tsx'
import { template as signupAdminNotify } from './signup-admin-notify.tsx'
import { template as gutefrageAdminNotify } from './gutefrage-admin-notify.tsx'
import { template as signupPassphrase } from './signup-passphrase.tsx'
import { template as questionSubmitted } from './question-submitted.tsx'
import { template as wediumReplyReminder } from './wedium-reply-reminder.tsx'
import { template as wediumEndspurt } from './wedium-endspurt.tsx'
import {
  welcomeTemplate,
  softLaunchTemplate,
  startTemplate,
  finalDayTemplate,
  sogehtsTemplate,
  dailyReportTemplate,
  dailyBriefTemplate,
  nudgeOpinionTemplate,
  nudgeRateTemplate,

  nudgeChatTemplate,
  notificationDigestTemplate,
  wediumSogehtsTemplate,
  wediumStartTemplate,
  wediumSoftLaunchTemplate,
  wediumFinalDayTemplate,
  wediumAccessTemplate,
  wediumResultTemplate,
} from './campaign.tsx'



export interface TemplateEntry {
  // deno-lint-ignore no-explicit-any
  component: ComponentType<any>
  subject: string | ((data: Record<string, unknown>) => string)
  displayName?: string
  previewData?: Record<string, unknown>
  to?: string | ((data: Record<string, unknown>) => string)
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  'signup-confirm': signupConfirm,
  'gutefrage-signup-confirm': signupConfirm,
  'wedium-signup-confirm': signupConfirm,
  'wedium-signup-welcome': welcomeTemplate,
  'event-channel-confirm': welcomeTemplate,
  'event-access': welcomeTemplate,
  'wedium-reply-reminder': wediumReplyReminder,
  'campaign-wedium-endspurt': wediumEndspurt,
  'wedium-nudge-opinion': nudgeOpinionTemplate,
  'wedium-nudge-rate': nudgeRateTemplate,
  'wedium-nudge-chat': nudgeChatTemplate,
  'gutefrage-admin-notify': gutefrageAdminNotify,
  'signup-admin-notify': signupAdminNotify,
  'signup-passphrase': signupPassphrase,
  'signup-welcome': welcomeTemplate,
  'campaign-soft-launch': softLaunchTemplate,
  'campaign-start': startTemplate,
  'campaign-final-day': finalDayTemplate,
  'campaign-sogehts': sogehtsTemplate,
  'daily-report': dailyReportTemplate,
  'daily-brief': dailyBriefTemplate,

  'question-submitted': questionSubmitted,
  'nudge-opinion': nudgeOpinionTemplate,
  'nudge-rate': nudgeRateTemplate,

  'nudge-chat': nudgeChatTemplate,
  'notification-digest': notificationDigestTemplate,
  'campaign-wedium-sogehts': wediumSogehtsTemplate,
  'campaign-wedium-start': wediumStartTemplate,
  'campaign-wedium-softlaunch': wediumSoftLaunchTemplate,
  'campaign-wedium-access': wediumAccessTemplate,
  'campaign-wedium-final-day': wediumFinalDayTemplate,
  'campaign-wedium-result': wediumResultTemplate,
}

