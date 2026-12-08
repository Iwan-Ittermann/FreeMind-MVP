CREATE OR REPLACE FUNCTION public.get_daily_report_opt_in() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE(bool_or(COALESCE((prefs->>'daily_report_opt_in')::boolean, true)), false) FROM public.event_signups WHERE event_slug='main' AND auth_user_id = auth.uid() $$;
CREATE OR REPLACE FUNCTION public.get_notification_digest_opt_in() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE(bool_or(COALESCE((prefs->>'notification_digest_opt_in')::boolean, true)), true) FROM public.event_signups WHERE event_slug='main' AND auth_user_id = auth.uid() $$;
CREATE OR REPLACE FUNCTION public.set_daily_report_opt_in(_enabled boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _rows integer; BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.event_signups SET prefs = prefs || jsonb_build_object('daily_report_opt_in', _enabled), updated_at = now() WHERE event_slug='main' AND auth_user_id = auth.uid();
  GET DIAGNOSTICS _rows = ROW_COUNT; RETURN _rows > 0; END $$;
CREATE OR REPLACE FUNCTION public.set_notification_digest_opt_in(_enabled boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _rows integer; BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.event_signups SET prefs = prefs || jsonb_build_object('notification_digest_opt_in', _enabled), updated_at = now() WHERE event_slug='main' AND auth_user_id = auth.uid();
  GET DIAGNOSTICS _rows = ROW_COUNT; RETURN _rows > 0; END $$;

DROP TRIGGER IF EXISTS mirror_event_signups_legacy ON public.event_signups;
DROP TRIGGER IF EXISTS mirror_event_campaigns_legacy ON public.event_campaign_sends;
DROP TRIGGER IF EXISTS mirror_event_participants_legacy ON public.event_participants;
DROP TRIGGER IF EXISTS mirror_signups ON public.signups;
DROP TRIGGER IF EXISTS mirror_wedium_signups ON public.wedium_signups;
DROP TRIGGER IF EXISTS mirror_gutefrage_signups ON public.gutefrage_signups;
DROP TRIGGER IF EXISTS mirror_verified ON public.verified_participants;
DROP TRIGGER IF EXISTS mirror_wedium_verified ON public.wedium_verified_participants;
DROP TRIGGER IF EXISTS mirror_campaign_sends ON public.campaign_sends;
DROP TRIGGER IF EXISTS mirror_wedium_campaign_sends ON public.wedium_campaign_sends;
DROP FUNCTION IF EXISTS public.mirror_event_to_legacy();
DROP FUNCTION IF EXISTS public.mirror_signup_to_event();
DROP FUNCTION IF EXISTS public.mirror_participant_to_event();
DROP FUNCTION IF EXISTS public.mirror_campaign_send_to_event();

CREATE SCHEMA IF NOT EXISTS legacy_archive;
REVOKE ALL ON SCHEMA legacy_archive FROM PUBLIC, anon, authenticated;
ALTER TABLE public.campaign_sends SET SCHEMA legacy_archive;
ALTER TABLE public.wedium_campaign_sends SET SCHEMA legacy_archive;
ALTER TABLE public.verified_participants SET SCHEMA legacy_archive;
ALTER TABLE public.wedium_verified_participants SET SCHEMA legacy_archive;
ALTER TABLE public.signups SET SCHEMA legacy_archive;
ALTER TABLE public.wedium_signups SET SCHEMA legacy_archive;
ALTER TABLE public.gutefrage_signups SET SCHEMA legacy_archive;
COMMENT ON SCHEMA legacy_archive IS 'DEPRECATED: frozen pre-event_* tables, kept for rollback only';