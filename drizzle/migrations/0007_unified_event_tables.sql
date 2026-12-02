CREATE TABLE public.event_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug text NOT NULL,
  legacy_table text NOT NULL,
  legacy_id uuid NOT NULL,
  email text NOT NULL,
  confirmed_at timestamptz,
  auth_user_id uuid,
  signup_ip inet,
  is_test boolean NOT NULL DEFAULT false,
  attribution jsonb NOT NULL DEFAULT '{}'::jsonb,
  prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (legacy_table, legacy_id)
);
CREATE INDEX event_signups_slug_email_idx ON public.event_signups(event_slug, lower(email));
CREATE INDEX event_signups_auth_user_idx ON public.event_signups(auth_user_id);
GRANT SELECT ON public.event_signups TO authenticated;
GRANT ALL ON public.event_signups TO service_role;
ALTER TABLE public.event_signups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read event signups" ON public.event_signups FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.event_participants (
  event_slug text NOT NULL,
  user_id uuid NOT NULL,
  signup_id uuid NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_slug, user_id)
);
GRANT SELECT ON public.event_participants TO authenticated;
GRANT ALL ON public.event_participants TO service_role;
ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own participation" ON public.event_participants FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.event_campaign_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug text NOT NULL,
  legacy_table text NOT NULL,
  legacy_id uuid NOT NULL,
  campaign_key text NOT NULL,
  signup_id uuid NOT NULL,
  recipient_email text NOT NULL,
  sent_at timestamptz NOT NULL,
  opened_at timestamptz,
  open_count integer NOT NULL DEFAULT 0,
  UNIQUE (legacy_table, legacy_id)
);
CREATE INDEX event_campaign_sends_slug_key_idx ON public.event_campaign_sends(event_slug, campaign_key);
GRANT SELECT ON public.event_campaign_sends TO authenticated;
GRANT ALL ON public.event_campaign_sends TO service_role;
ALTER TABLE public.event_campaign_sends ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read campaign sends" ON public.event_campaign_sends FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Mirror triggers (legacy tables stay the write path until edge functions are migrated)
CREATE OR REPLACE FUNCTION public.mirror_signup_to_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _slug text; _attr jsonb := '{}'::jsonb; _prefs jsonb := '{}'::jsonb; _test boolean := false; _j jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.event_signups WHERE legacy_table = TG_TABLE_NAME AND legacy_id = OLD.id;
    RETURN OLD;
  END IF;
  _j := to_jsonb(NEW);
  _slug := CASE TG_TABLE_NAME WHEN 'signups' THEN 'main' WHEN 'wedium_signups' THEN 'wedium' ELSE 'gutefrage' END;
  IF TG_TABLE_NAME = 'gutefrage_signups' THEN
    _attr := jsonb_strip_nulls(jsonb_build_object('post_id',_j->'post_id','utm_source',_j->'utm_source','utm_medium',_j->'utm_medium','utm_campaign',_j->'utm_campaign','utm_content',_j->'utm_content','analytics_id',_j->'analytics_id'));
    _test := COALESCE((_j->>'is_test')::boolean,false);
  ELSIF TG_TABLE_NAME = 'signups' THEN
    _prefs := jsonb_build_object('daily_report_opt_in',_j->'daily_report_opt_in','notification_digest_opt_in',_j->'notification_digest_opt_in');
  END IF;
  INSERT INTO public.event_signups (event_slug, legacy_table, legacy_id, email, confirmed_at, auth_user_id, signup_ip, is_test, attribution, prefs, created_at, updated_at)
  VALUES (_slug, TG_TABLE_NAME, NEW.id, NEW.email, NEW.confirmed_at, (_j->>'auth_user_id')::uuid, NEW.signup_ip, _test, _attr, _prefs, NEW.created_at, now())
  ON CONFLICT (legacy_table, legacy_id) DO UPDATE SET email=EXCLUDED.email, confirmed_at=EXCLUDED.confirmed_at, auth_user_id=EXCLUDED.auth_user_id, signup_ip=EXCLUDED.signup_ip, is_test=EXCLUDED.is_test, attribution=EXCLUDED.attribution, prefs=EXCLUDED.prefs, updated_at=now();
  RETURN NEW;
END $$;

CREATE TRIGGER mirror_signups AFTER INSERT OR UPDATE OR DELETE ON public.signups FOR EACH ROW EXECUTE FUNCTION public.mirror_signup_to_event();
CREATE TRIGGER mirror_wedium_signups AFTER INSERT OR UPDATE OR DELETE ON public.wedium_signups FOR EACH ROW EXECUTE FUNCTION public.mirror_signup_to_event();
CREATE TRIGGER mirror_gutefrage_signups AFTER INSERT OR UPDATE OR DELETE ON public.gutefrage_signups FOR EACH ROW EXECUTE FUNCTION public.mirror_signup_to_event();

CREATE OR REPLACE FUNCTION public.mirror_participant_to_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _slug text := CASE TG_TABLE_NAME WHEN 'verified_participants' THEN 'main' ELSE 'wedium' END;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.event_participants WHERE event_slug=_slug AND user_id=OLD.user_id; RETURN OLD;
  END IF;
  INSERT INTO public.event_participants (event_slug, user_id, signup_id, verified_at)
  VALUES (_slug, NEW.user_id, NEW.signup_id, NEW.verified_at)
  ON CONFLICT (event_slug, user_id) DO UPDATE SET signup_id=EXCLUDED.signup_id, verified_at=EXCLUDED.verified_at;
  RETURN NEW;
END $$;
CREATE TRIGGER mirror_verified AFTER INSERT OR UPDATE OR DELETE ON public.verified_participants FOR EACH ROW EXECUTE FUNCTION public.mirror_participant_to_event();
CREATE TRIGGER mirror_wedium_verified AFTER INSERT OR UPDATE OR DELETE ON public.wedium_verified_participants FOR EACH ROW EXECUTE FUNCTION public.mirror_participant_to_event();

CREATE OR REPLACE FUNCTION public.mirror_campaign_send_to_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _slug text := CASE TG_TABLE_NAME WHEN 'campaign_sends' THEN 'main' ELSE 'wedium' END;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.event_campaign_sends WHERE legacy_table=TG_TABLE_NAME AND legacy_id=OLD.id; RETURN OLD;
  END IF;
  INSERT INTO public.event_campaign_sends (event_slug, legacy_table, legacy_id, campaign_key, signup_id, recipient_email, sent_at, opened_at, open_count)
  VALUES (_slug, TG_TABLE_NAME, NEW.id, NEW.campaign_key, NEW.signup_id, NEW.recipient_email, NEW.sent_at, NEW.opened_at, NEW.open_count)
  ON CONFLICT (legacy_table, legacy_id) DO UPDATE SET opened_at=EXCLUDED.opened_at, open_count=EXCLUDED.open_count, sent_at=EXCLUDED.sent_at;
  RETURN NEW;
END $$;
CREATE TRIGGER mirror_campaign_sends AFTER INSERT OR UPDATE OR DELETE ON public.campaign_sends FOR EACH ROW EXECUTE FUNCTION public.mirror_campaign_send_to_event();
CREATE TRIGGER mirror_wedium_campaign_sends AFTER INSERT OR UPDATE OR DELETE ON public.wedium_campaign_sends FOR EACH ROW EXECUTE FUNCTION public.mirror_campaign_send_to_event();

-- Backfill via no-op updates is avoided; insert directly
UPDATE public.signups SET email = email;
UPDATE public.wedium_signups SET email = email;
UPDATE public.gutefrage_signups SET email = email;
UPDATE public.verified_participants SET verified_at = verified_at;
UPDATE public.wedium_verified_participants SET verified_at = verified_at;
UPDATE public.campaign_sends SET open_count = open_count;
UPDATE public.wedium_campaign_sends SET open_count = open_count;

CREATE OR REPLACE FUNCTION public.is_verified_participant(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT EXISTS (SELECT 1 FROM public.event_participants WHERE user_id = _user_id) $$;

COMMENT ON TABLE public.laws IS 'ARCHIVE CANDIDATE: legacy legal-reference experiment';
COMMENT ON TABLE public.test_diskussion_replies IS 'ARCHIVE CANDIDATE: legacy /test-diskussion survey';
COMMENT ON TABLE public.wedium_signups IS 'LEGACY WRITE PATH: mirrored into event_signups; migrate writers, then retire';
COMMENT ON TABLE public.gutefrage_signups IS 'LEGACY WRITE PATH: mirrored into event_signups; migrate writers, then retire';
COMMENT ON TABLE public.signups IS 'LEGACY WRITE PATH: mirrored into event_signups (event_slug=main); migrate writers, then retire';