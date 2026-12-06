CREATE FUNCTION public.record_event_campaign_delivery(_event_slug text,_campaign_key text,_signup_id uuid,_recipient_email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _source text;
BEGIN
  _source := CASE _event_slug WHEN 'main' THEN 'campaign_sends' WHEN 'wedium' THEN 'wedium_campaign_sends' END;
  IF _source IS NULL OR length(_campaign_key)>100 OR length(_recipient_email)>320 OR NOT EXISTS(SELECT 1 FROM public.event_signups WHERE event_slug=_event_slug AND legacy_id=_signup_id AND legacy_table IN ('signups','wedium_signups')) THEN RAISE EXCEPTION 'Invalid campaign delivery'; END IF;
  INSERT INTO public.event_campaign_sends(event_slug,legacy_table,legacy_id,campaign_key,signup_id,recipient_email,sent_at)
  VALUES(_event_slug,_source,gen_random_uuid(),_campaign_key,_signup_id,_recipient_email,now())
  ON CONFLICT(event_slug,campaign_key,signup_id) DO UPDATE SET recipient_email=EXCLUDED.recipient_email;
END $$;
REVOKE ALL ON FUNCTION public.record_event_campaign_delivery(text,text,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_event_campaign_delivery(text,text,uuid,text) TO service_role;