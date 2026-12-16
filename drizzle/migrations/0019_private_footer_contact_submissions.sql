CREATE TABLE public.contact_submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 email text NOT NULL CHECK (length(email) BETWEEN 3 AND 255),
 message text NOT NULL CHECK (length(message) BETWEEN 1 AND 2000),
 newsletter boolean NOT NULL DEFAULT false,
 language text NOT NULL DEFAULT 'de' CHECK (language IN ('de','en')),
 ip_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.contact_submissions TO authenticated;
GRANT ALL ON public.contact_submissions TO service_role;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY contact_submissions_admin_read ON public.contact_submissions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX contact_submissions_created_idx ON public.contact_submissions(created_at DESC);
CREATE INDEX contact_submissions_ip_created_idx ON public.contact_submissions(ip_hash, created_at DESC);
CREATE FUNCTION public.submit_contact(p_email text, p_message text, p_newsletter boolean, p_language text, p_ip_hash text) RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE submission_id uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
 IF (SELECT count(*) FROM public.contact_submissions WHERE ip_hash = p_ip_hash AND created_at > now() - interval '1 hour') >= 3 THEN
  RAISE EXCEPTION 'contact_rate_limited' USING ERRCODE = 'P0001';
 END IF;
 INSERT INTO public.contact_submissions(email,message,newsletter,language,ip_hash) VALUES(p_email,p_message,p_newsletter,p_language,p_ip_hash) RETURNING id INTO submission_id;
 RETURN submission_id;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_contact(text,text,boolean,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_contact(text,text,boolean,text,text) TO service_role;
COMMENT ON TABLE public.contact_submissions IS 'Private footer contact requests. Newsletter records interest only, not a confirmed marketing subscription. No event identity links.';