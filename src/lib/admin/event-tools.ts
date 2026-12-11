/**
 * Declarative per-event admin toolset (templates, bulk sends, texts, reports, polarization).
 * Rendered by EventToolsPanel in /admin/:slug; backed by each event's scoped admin function.
 */
export interface TemplateMeta { label: string; trigger: string; placeholders: string; campaign?: boolean; noBulk?: boolean }

export interface EventToolsConfig {
  /** Edge function that authorizes via the admin session. */
  fn: string;
  /** Multi-template editor (get_templates/save_template/send_campaign_now/campaign_stats). */
  templates?: Record<string, TemplateMeta>;
  /** Single confirm-template editor (get_template/save_template). */
  singleTemplate?: boolean;
  /** app_settings question/date tokens via get_event_texts/save_event_texts. */
  eventTexts?: { scope: 'berlin' | 'wedium'; hintKey: string };
  /** Question/date via set_question/set_event_date (gutefrage API). */
  questionDate?: boolean;
  polarization?: boolean;
  dailyReports?: boolean;
  endspurt?: boolean;
  importLegacy?: boolean;
}

const MAIN_TEMPLATES: Record<string, TemplateMeta> = {
  "signup-confirm": {
    label: "1. Verifizierung (Bestätigungslink)",
    trigger: "Sofort nach Anmeldung",
    placeholders: "{{confirmUrl}}",
  },
  "signup-welcome": {
    label: "2. Willkommen",
    trigger: "Nach Bestätigung des Links",
    placeholders: "{{passphrase}}, {{appUrl}}, {{goUrl}}, {{faqUrl}}",
  },
  "campaign-soft-launch": {
    label: "3. Soft launch today (mit Passphrase)",
    trigger: "20.08.2026, 00:01",
    placeholders: "{{passphrase}}, {{appUrl}}, {{goUrl}}, {{faqUrl}}",
    campaign: true,
  },
  "campaign-start": {
    label: "4. Start today!",
    trigger: "23.08.2026, 00:01",
    placeholders: "{{passphrase}}, {{appUrl}}, {{goUrl}}, {{faqUrl}}",
    campaign: true,
  },
  "campaign-final-day": {
    label: "5. Final day",
    trigger: "29.08.2026, 00:01",
    placeholders: "{{passphrase}}, {{appUrl}}, {{goUrl}}, {{faqUrl}}",
    campaign: true,
  },
  "campaign-sogehts": {
    label: "6. So geht's",
    trigger: "Nur manuell",
    placeholders:
      "{{sogehtsUrl}}, {{goUrl}}, {{appUrl}}, {{faqUrl}}, {{passphrase}}, Bilder: {{graphImg}}, {{diffImg}}, {{understandingImg}}, {{handImg}} (als ![alt]({{graphImg}}) einfügen)",
    campaign: true,
  },
  "daily-brief": {
    label: "7. Dein Tag (Kurz-Mail)",
    trigger: "Täglich 21:00 an Abonnenten",
    placeholders: "{{briefBody}}, {{briefYourDay}}, {{briefDate}}, {{goUrl}}, {{berichtUrl}}, {{appUrl}}",
  },
  "daily-report": {
    label: "7b. Tagesbericht (nur /bericht-Seite)",
    trigger: "Täglich 23:30, kein Mailversand",
    placeholders: "{{reportTitle}}, {{reportBody}}, {{reportStats}}, {{reportDate}}, {{berichtUrl}}, {{goUrl}}, {{appUrl}}",
  },

};


const WEDIUM_TEMPLATES: Record<string, TemplateMeta> = {
  "wedium-signup-confirm": {
    label: "1. Verifizierung (Bestätigungslink)",
    trigger: "Sofort nach Anmeldung auf /wedium",
    placeholders: "{{confirmUrl}}",
  },
  "wedium-signup-welcome": {
    label: "2. Willkommen (mit Passphrase)",
    trigger: "Nach Bestätigung des Links",
    placeholders: "{{passphrase}}, {{goUrl}}, {{wediumUrl}}, {{appUrl}}, {{faqUrl}}",
  },
  "campaign-wedium-sogehts": {
    label: "3. So geht's",
    trigger: "10.11.2026, 00:01",
    placeholders: "{{sogehtsUrl}}, {{goUrl}}, {{appUrl}}, {{faqUrl}}, {{passphrase}}",
    campaign: true,
  },
  "campaign-wedium-softlaunch": {
    label: "3b. Soft Launch (Probelauf)",
    trigger: "11.11.2026, 19:00",
    placeholders: "{{goUrl}}, {{appUrl}}, {{passphrase}}",
    campaign: true,
  },
  "campaign-wedium-start": {
    label: "4. Es startet heute",
    trigger: "12.11.2026, 00:01",
    placeholders: "{{passphrase}}, {{goUrl}}, {{appUrl}}, {{faqUrl}}",
    campaign: true,
  },
  "campaign-wedium-access": {
    label: "4b. 1-Klick-Zugang",
    trigger: "Manuell aus diesem Panel",
    placeholders: "{{goUrl}}, {{passphrase}}, {{eventQuestion}}, {{eventDate}}",
    campaign: true,
  },
  "campaign-wedium-final-day": {
    label: "5. Letzter Tag",
    trigger: "Deaktiviert – kein automatischer Versand",
    placeholders: "{{passphrase}}, {{goUrl}}, {{appUrl}}",
    campaign: true,
    noBulk: true,
  },
  "campaign-wedium-result": {
    label: "6. Ergebnis & Danke",
    trigger: "16.11.2026, 09:00",
    placeholders: "{{goUrl}}, {{appUrl}}",
    campaign: true,
  },
  "wedium-nudge-opinion": {
    label: "7. Nudge: Meinung posten",
    trigger: "Automatisch: bestätigt, aber keine Meinung (24 h)",
    placeholders: "{{goUrl}}, {{appUrl}}, {{passphrase}}",
    campaign: true,
  },
  "wedium-nudge-rate": {
    label: "8. Nudge: Bewerten",
    trigger: "Automatisch: Meinung da, aber nichts bewertet",
    placeholders: "{{goUrl}}, {{appUrl}}, {{sogehtsUrl}}, {{passphrase}}",
    campaign: true,
  },
  "wedium-nudge-chat": {
    label: "9. Nudge: Diskutieren",
    trigger: "Automatisch: bewertet, aber keine Nachricht",
    placeholders: "{{goUrl}}, {{appUrl}}, {{sogehtsUrl}}, {{passphrase}}",
    campaign: true,
  },
  "wedium-reply-reminder": {
    label: "10. Persönliche Antwort-Erinnerung",
    trigger: "Einzeln: letzte Chat-Nachricht vom Gegenüber, noch unbeantwortet",
    placeholders: "{{ownOpinion}}, {{partnerOpinion}}, {{messageExcerpt}}, {{unansweredCount}}, {{goUrl}}",
    campaign: true,
    noBulk: true,
  },
  "campaign-wedium-endspurt": {
    label: "11. Endspurt (individuell)",
    trigger: "Manuell. Ein Fokus pro Person: 1 Verständnis bewerten › 2 Antworten › 3 Chat starten › 4 Meinung posten. Überschrift und Einstieg werden je Fokus automatisch gesetzt (Betreff kommt von hier); Meinung, Chat-Blasen und Skala fügt die Mail automatisch ein.",
    placeholders: "{{ownOpinion}}, {{unratedCount}}, {{unansweredCount}}, {{goUrl}}, {{eventQuestion}}",
    campaign: true,
  },
};


export const EVENT_TOOLS: Record<string, EventToolsConfig> = {
  berlin: { fn: 'admin2-overview', templates: MAIN_TEMPLATES, polarization: true, dailyReports: true },
  wedium: {
    fn: 'admin3-overview', templates: WEDIUM_TEMPLATES, polarization: true, endspurt: true, importLegacy: true,
    eventTexts: { scope: 'wedium', hintKey: 'admin.tools.textsHintWedium' },
  },
  gutefrage: { fn: 'gutefrage-admin', singleTemplate: true, questionDate: true },
};

/** Template keys in display order; unknown keys sort last. */
export function sortTemplateKeys(keys: string[], meta: Record<string, TemplateMeta>): string[] {
  const order = Object.keys(meta);
  const rank = (k: string) => (order.indexOf(k) === -1 ? order.length : order.indexOf(k));
  return [...keys].sort((x, y) => rank(x) - rank(y));
}

/** Whether a template offers "send to all" buttons. */
export function canBulkSend(meta?: TemplateMeta): boolean {
  return !!meta?.campaign && !meta.noBulk;
}
