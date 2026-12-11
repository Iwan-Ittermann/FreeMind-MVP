UPDATE public.event_signups SET event_slug='berlin' WHERE event_slug='main';
UPDATE public.event_participants SET event_slug='berlin' WHERE event_slug='main';
UPDATE public.event_campaign_sends SET event_slug='berlin' WHERE event_slug='main';
UPDATE public.contact_channel_events SET event_slug='berlin' WHERE event_slug='main';
UPDATE public.app_settings SET key = 'berlin_' || substr(key, 6) WHERE key IN ('main_question_de','main_question_en','main_date_de','main_date_en');
DO $$
DECLARE r record; d text;
BEGIN
  FOR r IN SELECT p.oid FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
           AND p.proname IN ('get_daily_report_opt_in','get_notification_digest_opt_in','set_notification_digest_opt_in','record_event_campaign_delivery','set_daily_report_opt_in') LOOP
    d := replace(pg_get_functiondef(r.oid), '''main''', '''berlin''');
    EXECUTE d;
  END LOOP;
END $$;