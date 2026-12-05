ALTER TABLE public.event_signups ALTER COLUMN email DROP NOT NULL;
ALTER TABLE public.event_signups ALTER COLUMN legacy_table SET DEFAULT 'native';
ALTER TABLE public.event_signups ALTER COLUMN legacy_id SET DEFAULT gen_random_uuid();
ALTER TABLE public.event_signups ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'de';

CREATE TABLE public.contact_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_key_hash text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('email','telegram','whatsapp')),
  address_enc text,
  address_hash text,
  confirm_token_hash text,
  confirm_expires_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  language text NOT NULL DEFAULT 'de',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (master_key_hash, kind)
);
GRANT ALL ON public.contact_channels TO service_role;
ALTER TABLE public.contact_channels ENABLE ROW LEVEL SECURITY;
CREATE INDEX contact_channels_token_idx ON public.contact_channels (confirm_token_hash);

CREATE TABLE public.contact_channel_events (
  channel_id uuid NOT NULL REFERENCES public.contact_channels(id) ON DELETE CASCADE,
  event_slug text NOT NULL,
  event_signup_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, event_slug)
);
GRANT ALL ON public.contact_channel_events TO service_role;
GRANT SELECT ON public.contact_channel_events TO authenticated;
ALTER TABLE public.contact_channel_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read channel events" ON public.contact_channel_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Admin view: which channel kinds exist per signup, never the addresses.
CREATE OR REPLACE FUNCTION public.event_signup_channel_kinds(_event_slug text)
RETURNS TABLE(event_signup_id uuid, kind text, confirmed boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT ce.event_signup_id, c.kind, c.confirmed_at IS NOT NULL AND c.unsubscribed_at IS NULL
  FROM public.contact_channel_events ce JOIN public.contact_channels c ON c.id = ce.channel_id
  WHERE ce.event_slug = _event_slug AND public.has_role(auth.uid(), 'admin');
$$;
REVOKE EXECUTE ON FUNCTION public.event_signup_channel_kinds(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.event_signup_channel_kinds(text) TO authenticated;