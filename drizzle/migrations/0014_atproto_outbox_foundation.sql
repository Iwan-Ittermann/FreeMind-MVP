CREATE TABLE public.atproto_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug text NOT NULL,
  internal_ref text NOT NULL,
  did text,
  handle text,
  key_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_slug, internal_ref)
);
GRANT ALL ON public.atproto_identities TO service_role;
ALTER TABLE public.atproto_identities ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.atproto_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  item_count integer NOT NULL DEFAULT 0,
  identity_count integer NOT NULL DEFAULT 0,
  rounded_at timestamptz,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.atproto_batches TO service_role;
ALTER TABLE public.atproto_batches ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.atproto_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_slug text NOT NULL,
  identity_id uuid NOT NULL REFERENCES public.atproto_identities(id) ON DELETE CASCADE,
  record_kind text NOT NULL,
  source_id uuid NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  release_after timestamptz NOT NULL,
  release_deadline timestamptz NOT NULL,
  batch_id uuid REFERENCES public.atproto_batches(id),
  idempotency_key text NOT NULL UNIQUE,
  published_uri text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.atproto_outbox TO service_role;
ALTER TABLE public.atproto_outbox ENABLE ROW LEVEL SECURITY;
CREATE INDEX atproto_outbox_pending_idx ON public.atproto_outbox (event_slug, status, release_after);

INSERT INTO public.app_settings (key, value) VALUES ('atproto_enabled', 'false')
ON CONFLICT (key) DO NOTHING;