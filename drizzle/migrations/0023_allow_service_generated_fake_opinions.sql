CREATE OR REPLACE FUNCTION public.guard_native_event_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE tid uuid; ev public.events; BEGIN
 IF TG_TABLE_NAME='chat_messages' THEN SELECT topic_id INTO tid FROM public.chats WHERE id=NEW.chat_id; ELSE tid:=NEW.topic_id; END IF;
 SELECT e.* INTO ev FROM public.events e JOIN public.topics t ON t.short_code=e.config->>'topic_short_code' WHERE t.id=tid LIMIT 1;
 IF FOUND THEN
  IF TG_TABLE_NAME='opinions' THEN
   IF (auth.role() = 'service_role' OR public.has_role(auth.uid(),'admin')) AND EXISTS(SELECT 1 FROM public.fake_nodes f WHERE f.topic_id=tid AND public.fake_node_user_id(f.id)=NEW.user_id) THEN RETURN NEW; END IF;
  END IF;
  IF ev.phase <> 'live' OR (ev.starts_at IS NOT NULL AND current_date < ev.starts_at) OR (ev.ends_at IS NOT NULL AND current_date > ev.ends_at) THEN RAISE EXCEPTION 'Event is not open' USING ERRCODE='42501'; END IF;
  IF NOT public.is_event_participant(ev.slug) THEN RAISE EXCEPTION 'Join this event first' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $function$;

-- Integration regression: all fixture rows and request claims are rolled back.
DO $test$
DECLARE
 tid uuid := gen_random_uuid();
 fid uuid := gen_random_uuid();
 fid2 uuid := gen_random_uuid();
 uid uuid := gen_random_uuid();
 code text;
 test_slug text := 'qa-fake-' || substr(gen_random_uuid()::text,1,8);
 admin_uid uuid;
BEGIN
 BEGIN
  code := public.generate_topic_short_code();
  INSERT INTO public.topics(id,title,short_code,url_slug) VALUES(tid,'Fake guard regression',code,test_slug);
  INSERT INTO public.events(slug,title,phase,config) VALUES(test_slug,'Fake guard regression','live',jsonb_build_object('topic_short_code',code));
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  PERFORM set_config('request.jwt.claim.role','service_role',true);
  PERFORM set_config('request.jwt.claim.sub','',true);
  INSERT INTO public.fake_nodes(id,topic_id,opinion_text) VALUES(fid,tid,'First regression opinion'),(fid2,tid,'Second regression opinion');
  IF (SELECT count(*) FROM public.opinions WHERE topic_id=tid AND id IN(fid,fid2) AND visible) <> 2 THEN RAISE EXCEPTION 'Service fake batch did not mirror two opinions'; END IF;
  BEGIN
   INSERT INTO public.opinions(topic_id,user_id,text) VALUES(tid,uid,'Real service opinion');
   RAISE EXCEPTION 'Service role bypassed real participation gate';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',uid)::text,true);
  PERFORM set_config('request.jwt.claim.role','authenticated',true);
  PERFORM set_config('request.jwt.claim.sub',uid::text,true);
  BEGIN
   UPDATE public.opinions SET text='Forged fake update' WHERE id=fid;
   RAISE EXCEPTION 'Non-admin bypassed gate using fake identity';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  SELECT user_id INTO admin_uid FROM public.user_roles WHERE role='admin' LIMIT 1;
  IF admin_uid IS NULL THEN RAISE EXCEPTION 'Admin regression fixture unavailable'; END IF;
  PERFORM set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',admin_uid)::text,true);
  PERFORM set_config('request.jwt.claim.sub',admin_uid::text,true);
  UPDATE public.fake_nodes SET opinion_text='Admin regression update' WHERE id=fid;
  IF (SELECT text FROM public.opinions WHERE id=fid) <> 'Admin regression update' THEN RAISE EXCEPTION 'Admin fake update did not mirror'; END IF;
  UPDATE public.events SET phase='ended' WHERE events.slug=test_slug;
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  PERFORM set_config('request.jwt.claim.role','service_role',true);
  PERFORM set_config('request.jwt.claim.sub','',true);
  INSERT INTO public.fake_nodes(topic_id,opinion_text) VALUES(tid,'Closed-event fake regression');
  BEGIN
   INSERT INTO public.opinions(topic_id,user_id,text) VALUES(tid,uid,'Closed-event real regression');
   RAISE EXCEPTION 'Service role bypassed closed-event gate for real opinion';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='rollback successful regression fixtures';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
 RAISE NOTICE 'Fake guard regression passed: service batch, real membership denial, non-admin fake denial, admin fake update, closed fake allowance, closed real denial';
END $test$;