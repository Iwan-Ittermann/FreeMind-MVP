ALTER TABLE public.event_signups ADD COLUMN confirm_token text, ADD COLUMN confirm_token_expires_at timestamptz, ADD COLUMN passphrase text, ADD COLUMN passphrase_issued_at timestamptz, ADD COLUMN last_passphrase_sent_at timestamptz;
ALTER TABLE public.event_campaign_sends ALTER COLUMN sent_at SET DEFAULT now();
UPDATE public.event_signups e SET confirm_token=s.confirm_token, confirm_token_expires_at=s.confirm_token_expires_at, passphrase=s.passphrase, passphrase_issued_at=s.passphrase_issued_at, last_passphrase_sent_at=s.last_passphrase_sent_at FROM public.signups s WHERE e.legacy_table='signups' AND e.legacy_id=s.id;
UPDATE public.event_signups e SET confirm_token=s.confirm_token, confirm_token_expires_at=s.confirm_token_expires_at, passphrase=s.passphrase, passphrase_issued_at=s.passphrase_issued_at, last_passphrase_sent_at=s.last_passphrase_sent_at FROM public.wedium_signups s WHERE e.legacy_table='wedium_signups' AND e.legacy_id=s.id;
UPDATE public.event_signups e SET confirm_token=s.confirm_token, confirm_token_expires_at=s.confirm_token_expires_at FROM public.gutefrage_signups s WHERE e.legacy_table='gutefrage_signups' AND e.legacy_id=s.id;
CREATE UNIQUE INDEX event_signups_legacy_email_unique ON public.event_signups(event_slug,lower(email)) WHERE legacy_table <> 'native';
CREATE UNIQUE INDEX event_campaign_sends_delivery_unique ON public.event_campaign_sends(event_slug,campaign_key,signup_id);

CREATE OR REPLACE FUNCTION public.mirror_signup_to_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _slug text; _attr jsonb := '{}'::jsonb; _prefs jsonb := '{}'::jsonb; _test boolean := false; _j jsonb;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN COALESCE(NEW,OLD); END IF;
  IF TG_OP = 'DELETE' THEN
    _slug := CASE TG_TABLE_NAME WHEN 'signups' THEN 'main' WHEN 'wedium_signups' THEN 'wedium' ELSE 'gutefrage' END;
    DELETE FROM public.event_participants WHERE event_slug=_slug AND signup_id=OLD.id;
    DELETE FROM public.event_campaign_sends WHERE event_slug=_slug AND signup_id=OLD.id;
    DELETE FROM public.event_signups WHERE legacy_table=TG_TABLE_NAME AND legacy_id=OLD.id;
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
  INSERT INTO public.event_signups(event_slug,legacy_table,legacy_id,email,confirmed_at,auth_user_id,signup_ip,is_test,attribution,prefs,created_at,updated_at,confirm_token,confirm_token_expires_at,passphrase,passphrase_issued_at,last_passphrase_sent_at)
  VALUES(_slug,TG_TABLE_NAME,NEW.id,NEW.email,NEW.confirmed_at,(_j->>'auth_user_id')::uuid,NEW.signup_ip,_test,_attr,_prefs,NEW.created_at,now(),_j->>'confirm_token',(_j->>'confirm_token_expires_at')::timestamptz,_j->>'passphrase',(_j->>'passphrase_issued_at')::timestamptz,(_j->>'last_passphrase_sent_at')::timestamptz)
  ON CONFLICT(legacy_table,legacy_id) DO UPDATE SET email=EXCLUDED.email,confirmed_at=EXCLUDED.confirmed_at,auth_user_id=EXCLUDED.auth_user_id,signup_ip=EXCLUDED.signup_ip,is_test=EXCLUDED.is_test,attribution=EXCLUDED.attribution,prefs=EXCLUDED.prefs,updated_at=now(),confirm_token=EXCLUDED.confirm_token,confirm_token_expires_at=EXCLUDED.confirm_token_expires_at,passphrase=EXCLUDED.passphrase,passphrase_issued_at=EXCLUDED.passphrase_issued_at,last_passphrase_sent_at=EXCLUDED.last_passphrase_sent_at;
  RETURN NEW;
END $$;

-- Prevent round trips for the existing participant and campaign mirrors.
DO $$ DECLARE _name text; _def text; BEGIN
  FOREACH _name IN ARRAY ARRAY['mirror_participant_to_event','mirror_campaign_send_to_event'] LOOP
    SELECT pg_get_functiondef(p.oid) INTO _def FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname=_name;
    EXECUTE replace(_def,'BEGIN','BEGIN IF pg_trigger_depth() > 1 THEN RETURN COALESCE(NEW,OLD); END IF;');
  END LOOP;
END $$;

-- Temporary reverse mirror: old UI/RPC readers and rolling deployments stay compatible.
-- Table names are chosen exclusively from a fixed allowlist, never from client input.
CREATE FUNCTION public.mirror_event_to_legacy() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _j jsonb; _target text; _key text := 'id'; _value uuid; _updates text; _slug text;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN COALESCE(NEW,OLD); END IF;
  _j := CASE WHEN TG_OP='DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  _slug := _j->>'event_slug';
  IF TG_TABLE_NAME='event_signups' THEN
    _target := CASE WHEN _slug='main' AND _j->>'legacy_table'='signups' THEN 'signups' WHEN _slug='wedium' AND _j->>'legacy_table'='wedium_signups' THEN 'wedium_signups' WHEN _slug='gutefrage' AND _j->>'legacy_table'='gutefrage_signups' THEN 'gutefrage_signups' END;
    _value := (_j->>'legacy_id')::uuid;
    _j := _j || COALESCE(_j->'attribution','{}'::jsonb) || COALESCE(_j->'prefs','{}'::jsonb) || jsonb_build_object('id',_value,'updated_at',now());
    IF _target='signups' THEN _j := jsonb_build_object('daily_report_opt_in',true,'notification_digest_opt_in',true) || _j; END IF;
    IF _target='gutefrage_signups' THEN _j := jsonb_build_object('post_id','unattributed') || _j; END IF;
    IF TG_OP='DELETE' AND _target IS NOT NULL THEN
      DELETE FROM public.event_participants WHERE event_slug=_slug AND signup_id=_value;
      DELETE FROM public.event_campaign_sends WHERE event_slug=_slug AND signup_id=_value;
    END IF;
  ELSIF TG_TABLE_NAME='event_campaign_sends' THEN
    _target := CASE WHEN _slug='main' AND _j->>'legacy_table'='campaign_sends' THEN 'campaign_sends' WHEN _slug='wedium' AND _j->>'legacy_table'='wedium_campaign_sends' THEN 'wedium_campaign_sends' END;
    _value := (_j->>'legacy_id')::uuid;
    _j := _j || jsonb_build_object('id',_value);
  ELSE
    -- Native event memberships never enter the historic participant lists.
    IF NOT EXISTS(SELECT 1 FROM public.event_signups s WHERE s.event_slug=_slug AND s.legacy_id=(_j->>'signup_id')::uuid AND s.legacy_table IN ('signups','wedium_signups')) AND TG_OP <> 'DELETE' THEN RETURN NEW; END IF;
    _target := CASE _slug WHEN 'main' THEN 'verified_participants' WHEN 'wedium' THEN 'wedium_verified_participants' END;
    _key := 'user_id'; _value := (_j->>'user_id')::uuid;
  END IF;
  IF _target IS NULL THEN RETURN COALESCE(NEW,OLD); END IF;
  IF TG_OP='DELETE' THEN
    EXECUTE format('DELETE FROM public.%I WHERE %I=$1',_target,_key) USING _value;
    RETURN OLD;
  END IF;
  SELECT string_agg(format('%I=EXCLUDED.%I',column_name,column_name),',') INTO _updates FROM information_schema.columns WHERE table_schema='public' AND table_name=_target AND column_name<>_key;
  EXECUTE format('INSERT INTO public.%I SELECT (jsonb_populate_record(NULL::public.%I,$1)).* ON CONFLICT (%I) DO UPDATE SET %s',_target,_target,_key,_updates) USING _j;
  RETURN NEW;
END $$;
CREATE TRIGGER mirror_event_signups_legacy AFTER INSERT OR UPDATE OR DELETE ON public.event_signups FOR EACH ROW EXECUTE FUNCTION public.mirror_event_to_legacy();
CREATE TRIGGER mirror_event_campaigns_legacy AFTER INSERT OR UPDATE OR DELETE ON public.event_campaign_sends FOR EACH ROW EXECUTE FUNCTION public.mirror_event_to_legacy();
CREATE TRIGGER mirror_event_participants_legacy AFTER INSERT OR UPDATE OR DELETE ON public.event_participants FOR EACH ROW EXECUTE FUNCTION public.mirror_event_to_legacy();
REVOKE EXECUTE ON FUNCTION public.mirror_event_to_legacy() FROM PUBLIC,anon,authenticated;
COMMENT ON TABLE public.signups IS 'COMPATIBILITY MIRROR: edge functions write event_signups; retain for old UI and preference RPCs';
COMMENT ON TABLE public.wedium_signups IS 'COMPATIBILITY MIRROR: edge functions write event_signups; retain for old UI';
COMMENT ON TABLE public.gutefrage_signups IS 'COMPATIBILITY MIRROR: edge functions write event_signups; retain for old UI';
COMMENT ON TABLE public.campaign_sends IS 'COMPATIBILITY MIRROR: edge functions write event_campaign_sends';
COMMENT ON TABLE public.wedium_campaign_sends IS 'COMPATIBILITY MIRROR: edge functions write event_campaign_sends';
COMMENT ON TABLE public.verified_participants IS 'COMPATIBILITY MIRROR: edge functions write event_participants';
COMMENT ON TABLE public.wedium_verified_participants IS 'COMPATIBILITY MIRROR: edge functions write event_participants';