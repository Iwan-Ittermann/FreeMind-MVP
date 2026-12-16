-- Run as the service role against the real function; removes only its own rows.
DO $$
DECLARE ids uuid[] := '{}'; row_id uuid; key text := 'internal-rate-check:' || gen_random_uuid(); limited boolean := false;
BEGIN
  FOR i IN 1..3 LOOP
    SELECT public.submit_contact('rate-check@example.com', 'Internal rate-limit regression', false, 'de', key) INTO row_id;
    ids := array_append(ids, row_id);
  END LOOP;
  BEGIN
    PERFORM public.submit_contact('rate-check@example.com', 'Fourth request must fail', false, 'de', key);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'contact_rate_limited' THEN RAISE; END IF;
    limited := true;
  END;
  IF NOT limited THEN RAISE EXCEPTION 'Fourth hourly contact was accepted'; END IF;
  DELETE FROM public.contact_submissions WHERE id = ANY(ids);
END;
$$;
