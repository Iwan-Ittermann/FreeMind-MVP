ALTER TABLE public.chat_requests ADD COLUMN swipe_difference integer, ADD COLUMN ai_intro text, ADD COLUMN intro_kind text, ADD COLUMN intro_language text;
CREATE UNIQUE INDEX swipe_request_pair ON public.chat_requests(topic_id, least(requester_opinion_id,target_opinion_id), greatest(requester_opinion_id,target_opinion_id)) WHERE swipe_difference IS NOT NULL;
CREATE FUNCTION public.guard_swipe_write() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tid uuid; ev public.events; owner_id uuid; req public.chat_requests; BEGIN
 IF TG_TABLE_NAME='chat_messages' THEN SELECT topic_id INTO tid FROM chats WHERE id=NEW.chat_id; ELSE tid:=NEW.topic_id; END IF;
 SELECT e.* INTO ev FROM events e JOIN topics t ON t.short_code=e.config->>'topic_short_code' WHERE t.id=tid AND e.config->>'swipe_interface'='true';
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF TG_TABLE_NAME='chat_requests' THEN
  IF auth.role()='service_role' AND TG_OP='UPDATE' AND NEW.status=OLD.status AND NEW.requester_opinion_id=OLD.requester_opinion_id AND NEW.target_opinion_id=OLD.target_opinion_id AND NEW.swipe_difference=OLD.swipe_difference AND NEW.topic_id=OLD.topic_id THEN RETURN NEW; END IF;
  IF current_setting('app.swipe_rpc',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Use swipe request action' USING ERRCODE='42501'; END IF;
 END IF;
 IF ev.phase<>'live' OR (ev.starts_at IS NOT NULL AND current_date<ev.starts_at) OR (ev.ends_at IS NOT NULL AND current_date>ev.ends_at) OR NOT is_event_participant(ev.slug) THEN RAISE EXCEPTION 'Event is not open or joined' USING ERRCODE='42501'; END IF;
 IF TG_TABLE_NAME='opinion_ratings' THEN
  SELECT user_id INTO owner_id FROM opinions WHERE id=NEW.rater_opinion_id AND topic_id=tid AND visible=true;
  IF owner_id IS DISTINCT FROM auth.uid() OR NEW.rater_opinion_id=NEW.target_opinion_id OR NOT EXISTS(SELECT 1 FROM opinions WHERE id=NEW.target_opinion_id AND topic_id=tid AND visible=true) THEN RAISE EXCEPTION 'Invalid rating pair' USING ERRCODE='42501'; END IF;
 ELSIF TG_TABLE_NAME IN ('chats','chat_messages') THEN
  IF TG_TABLE_NAME='chat_messages' THEN SELECT r.* INTO req FROM chat_requests r JOIN chats c ON c.id=NEW.chat_id WHERE r.topic_id=c.topic_id AND least(r.requester_opinion_id,r.target_opinion_id)=least(c.opinion_a_id,c.opinion_b_id) AND greatest(r.requester_opinion_id,r.target_opinion_id)=greatest(c.opinion_a_id,c.opinion_b_id) AND r.status='accepted';
  ELSE SELECT r.* INTO req FROM chat_requests r WHERE r.topic_id=tid AND least(r.requester_opinion_id,r.target_opinion_id)=least(NEW.opinion_a_id,NEW.opinion_b_id) AND greatest(r.requester_opinion_id,r.target_opinion_id)=greatest(NEW.opinion_a_id,NEW.opinion_b_id) AND r.status='accepted'; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Accept the request first' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_swipe_request BEFORE INSERT OR UPDATE ON public.chat_requests FOR EACH ROW EXECUTE FUNCTION public.guard_swipe_write();
CREATE TRIGGER guard_swipe_rating BEFORE INSERT OR UPDATE ON public.opinion_ratings FOR EACH ROW EXECUTE FUNCTION public.guard_swipe_write();
CREATE TRIGGER guard_swipe_chat BEFORE INSERT ON public.chats FOR EACH ROW EXECUTE FUNCTION public.guard_swipe_write();
CREATE TRIGGER guard_swipe_message BEFORE INSERT ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.guard_swipe_write();
CREATE FUNCTION public.swipe_opinion(p_slug text,p_target uuid,p_difference integer,p_language text DEFAULT 'en') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ev public.events; tid uuid; mine public.opinions; other public.opinions; req public.chat_requests; threshold integer; created boolean:=false; BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
 SELECT * INTO ev FROM events WHERE slug=p_slug AND config->>'swipe_interface'='true';
 IF NOT FOUND OR ev.phase<>'live' OR (ev.starts_at IS NOT NULL AND current_date<ev.starts_at) OR (ev.ends_at IS NOT NULL AND current_date>ev.ends_at) OR NOT is_event_participant(p_slug) THEN RAISE EXCEPTION 'Event is not open or joined' USING ERRCODE='42501'; END IF;
 SELECT id INTO tid FROM topics WHERE short_code=ev.config->>'topic_short_code';
 SELECT * INTO mine FROM opinions WHERE topic_id=tid AND user_id=auth.uid() AND visible=true;
 SELECT * INTO other FROM opinions WHERE topic_id=tid AND id=p_target AND visible=true;
 IF mine.id IS NULL OR other.id IS NULL OR mine.id=other.id OR p_difference IS NULL OR p_difference<0 OR p_difference>10 THEN RAISE EXCEPTION 'Invalid rating pair' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM user_blocks WHERE (blocker_id=mine.user_id AND blocked_user_id=other.user_id) OR (blocker_id=other.user_id AND blocked_user_id=mine.user_id)) THEN RAISE EXCEPTION 'Blocked pair' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(least(mine.id,other.id)::text||greatest(mine.id,other.id)::text,0));
 INSERT INTO opinion_ratings(topic_id,rater_opinion_id,target_opinion_id,disagreement) VALUES(tid,mine.id,other.id,p_difference) ON CONFLICT(rater_opinion_id,target_opinion_id) DO UPDATE SET disagreement=EXCLUDED.disagreement,updated_at=now();
 INSERT INTO rating_events(topic_id,rater_id,kind,target_opinion_id,value) VALUES(tid,auth.uid(),'difference',other.id,p_difference);
 threshold:=greatest(1,least(5,coalesce((ev.config->>'swipe_threshold')::integer,1)));
 SELECT * INTO req FROM chat_requests WHERE topic_id=tid AND least(requester_opinion_id,target_opinion_id)=least(mine.id,other.id) AND greatest(requester_opinion_id,target_opinion_id)=greatest(mine.id,other.id) ORDER BY created_at LIMIT 1;
 IF req.id IS NULL AND abs(p_difference-5)>=threshold THEN
  PERFORM set_config('app.swipe_rpc','on',true);
  INSERT INTO chat_requests(topic_id,requester_opinion_id,target_opinion_id,status,swipe_difference,ai_intro,intro_kind,intro_language) VALUES(tid,mine.id,other.id,'pending',p_difference,CASE WHEN p_language='de' THEN 'Diese beiden Perspektiven wurden für ein Gespräch zusammengebracht.' ELSE 'These two perspectives have been brought together for a conversation.' END,'automatic',CASE WHEN p_language='de' THEN 'de' ELSE 'en' END) RETURNING * INTO req;
  created:=true;
  INSERT INTO notifications(user_id,topic_id,opinion_id,type,title,link) VALUES(other.user_id,tid,mine.id,'chat_request',CASE WHEN p_language='de' THEN 'Neue Gesprächsanfrage' ELSE 'New conversation request' END,'/'||p_slug||'/go?chat='||mine.id::text);
 END IF;
 RETURN jsonb_build_object('request_id',req.id,'created',created,'status',req.status,'mine_text',mine.text,'other_text',other.text,'difference',p_difference);
END $$;
REVOKE ALL ON FUNCTION public.swipe_opinion(text,uuid,integer,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.swipe_opinion(text,uuid,integer,text) TO authenticated;
CREATE FUNCTION public.swipe_request_action(p_request uuid,p_action text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE req public.chat_requests; owner_a uuid; owner_b uuid; chat_id uuid; BEGIN
 SELECT * INTO req FROM chat_requests WHERE id=p_request AND swipe_difference IS NOT NULL FOR UPDATE;
 SELECT user_id INTO owner_a FROM opinions WHERE id=req.requester_opinion_id;
 SELECT user_id INTO owner_b FROM opinions WHERE id=req.target_opinion_id;
 IF auth.uid() IS NULL OR req.id IS NULL OR (p_action='cancel' AND auth.uid() IS DISTINCT FROM owner_a) OR (p_action IN ('accept','decline') AND auth.uid() IS DISTINCT FROM owner_b) OR p_action NOT IN ('cancel','accept','decline') OR p_action IS NULL THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM user_blocks WHERE (blocker_id=owner_a AND blocked_user_id=owner_b) OR (blocker_id=owner_b AND blocked_user_id=owner_a)) THEN RAISE EXCEPTION 'Blocked pair' USING ERRCODE='42501'; END IF;
 IF req.status<>'pending' THEN RETURN NULL; END IF;
 PERFORM set_config('app.swipe_rpc','on',true);
 UPDATE chat_requests SET status=CASE WHEN p_action='accept' THEN 'accepted' ELSE 'declined' END,updated_at=now() WHERE id=req.id;
 IF p_action='accept' THEN SELECT public.get_or_create_chat(req.topic_id,req.requester_opinion_id,req.target_opinion_id) INTO chat_id; END IF;
 RETURN chat_id;
END $$;
REVOKE ALL ON FUNCTION public.swipe_request_action(uuid,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.swipe_request_action(uuid,text) TO authenticated;
CREATE FUNCTION public.swipe_public_chats(p_topic uuid) RETURNS TABLE(id uuid,opinion_a_id uuid,opinion_b_id uuid,difference integer,introduction text,intro_kind text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT c.id,c.opinion_a_id,c.opinion_b_id,r.swipe_difference,r.ai_intro,r.intro_kind FROM chats c JOIN chat_requests r ON r.topic_id=c.topic_id AND least(r.requester_opinion_id,r.target_opinion_id)=least(c.opinion_a_id,c.opinion_b_id) AND greatest(r.requester_opinion_id,r.target_opinion_id)=greatest(c.opinion_a_id,c.opinion_b_id) WHERE c.topic_id=p_topic AND r.status='accepted' AND EXISTS(SELECT 1 FROM opinions WHERE id=c.opinion_a_id AND visible=true) AND EXISTS(SELECT 1 FROM opinions WHERE id=c.opinion_b_id AND visible=true);
$$;
GRANT EXECUTE ON FUNCTION public.swipe_public_chats(uuid) TO anon,authenticated;
CREATE FUNCTION public.guard_swipe_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF OLD.swipe_difference IS NOT NULL AND EXISTS(SELECT 1 FROM opinions WHERE id=OLD.requester_opinion_id) AND EXISTS(SELECT 1 FROM opinions WHERE id=OLD.target_opinion_id) AND auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Cancel the request instead' USING ERRCODE='42501'; END IF; RETURN OLD; END $$;
CREATE TRIGGER guard_swipe_request_delete BEFORE DELETE ON public.chat_requests FOR EACH ROW EXECUTE FUNCTION public.guard_swipe_delete();
REVOKE ALL ON FUNCTION public.guard_swipe_write(),public.guard_swipe_delete() FROM PUBLIC,anon,authenticated;