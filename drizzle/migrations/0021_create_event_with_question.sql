CREATE OR REPLACE FUNCTION public.create_event_with_question(p_slug text, p_title text, p_question text, p_starts_at date DEFAULT NULL, p_ends_at date DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE code text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admin required' USING ERRCODE='42501'; END IF;
 IF p_slug IS NULL OR p_slug !~ '^[a-z0-9][a-z0-9-]{1,39}$' OR p_slug IN ('berlin','wedium','gutefrage','admin','go','confirm','legal','about','sim','2') THEN RAISE EXCEPTION 'Invalid slug' USING ERRCODE='22023'; END IF;
 IF p_title IS NULL OR length(trim(p_title)) NOT BETWEEN 1 AND 120 OR p_question IS NULL OR length(trim(p_question)) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Invalid title or question' USING ERRCODE='22023'; END IF;
 IF p_ends_at < p_starts_at THEN RAISE EXCEPTION 'End before start' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('create-event-question'));
 code := public.generate_topic_short_code();
 INSERT INTO public.topics(title,short_code,url_slug,created_by) VALUES(trim(p_question),code,p_slug,auth.uid());
 INSERT INTO public.events(slug,title,starts_at,ends_at,config,created_by) VALUES(p_slug,trim(p_title),p_starts_at,p_ends_at,jsonb_build_object('topic_short_code',code,'question',trim(p_question)),auth.uid());
 RETURN p_slug;
END $$;
REVOKE ALL ON FUNCTION public.create_event_with_question(text,text,text,date,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_event_with_question(text,text,text,date,date) TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_native_event_write() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tid uuid; ev public.events; BEGIN
 IF TG_TABLE_NAME='chat_messages' THEN SELECT topic_id INTO tid FROM public.chats WHERE id=NEW.chat_id; ELSE tid:=NEW.topic_id; END IF;
 SELECT e.* INTO ev FROM public.events e JOIN public.topics t ON t.short_code=e.config->>'topic_short_code' WHERE t.id=tid LIMIT 1;
 IF FOUND THEN
  IF ev.phase <> 'live' OR (ev.starts_at IS NOT NULL AND current_date < ev.starts_at) OR (ev.ends_at IS NOT NULL AND current_date > ev.ends_at) THEN RAISE EXCEPTION 'Event is not open' USING ERRCODE='42501'; END IF;
  IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.event_participants WHERE event_slug=ev.slug AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Join this event first' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_native_event_opinion BEFORE INSERT OR UPDATE ON public.opinions FOR EACH ROW EXECUTE FUNCTION public.guard_native_event_write();
CREATE TRIGGER guard_native_event_chat BEFORE INSERT ON public.chats FOR EACH ROW EXECUTE FUNCTION public.guard_native_event_write();
CREATE TRIGGER guard_native_event_message BEFORE INSERT ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.guard_native_event_write();
COMMENT ON FUNCTION public.create_event_with_question(text,text,text,date,date) IS 'Admin-only atomic native event and topic creation; no legacy topic fallback.';