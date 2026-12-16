CREATE OR REPLACE FUNCTION public.is_event_participant(p_slug text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.event_participants WHERE event_slug=p_slug AND user_id=auth.uid()) $$;
REVOKE ALL ON FUNCTION public.is_event_participant(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_event_participant(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.guard_native_event_write() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tid uuid; ev public.events; BEGIN
 IF TG_TABLE_NAME='chat_messages' THEN SELECT topic_id INTO tid FROM public.chats WHERE id=NEW.chat_id; ELSE tid:=NEW.topic_id; END IF;
 SELECT e.* INTO ev FROM public.events e JOIN public.topics t ON t.short_code=e.config->>'topic_short_code' WHERE t.id=tid LIMIT 1;
 IF FOUND THEN
  IF TG_TABLE_NAME='opinions' THEN
   IF public.has_role(auth.uid(),'admin') AND EXISTS(SELECT 1 FROM public.fake_nodes f WHERE f.topic_id=tid AND public.fake_node_user_id(f.id)=NEW.user_id) THEN RETURN NEW; END IF;
  END IF;
  IF ev.phase <> 'live' OR (ev.starts_at IS NOT NULL AND current_date < ev.starts_at) OR (ev.ends_at IS NOT NULL AND current_date > ev.ends_at) THEN RAISE EXCEPTION 'Event is not open' USING ERRCODE='42501'; END IF;
  IF NOT public.is_event_participant(ev.slug) THEN RAISE EXCEPTION 'Join this event first' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;