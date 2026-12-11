DO $$
DECLARE r record; d text;
BEGIN
  FOR r IN SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
           WHERE n.nspname='public' AND p.proname='submit_opinion' LOOP
    d := pg_get_functiondef(r.oid);
    IF position('opinions_open_at' in d) > 0 THEN
      d := replace(d, 'opinions_open_at', 'discussion_open_at');
      d := replace(d, 'Submission window not open yet', 'Discussion not open yet');
      EXECUTE d;
    END IF;
  END LOOP;
END $$;