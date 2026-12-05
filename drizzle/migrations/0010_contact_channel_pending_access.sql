ALTER TABLE public.contact_channels ADD COLUMN IF NOT EXISTS pending_access_enc text;
ALTER TABLE public.contact_channels ADD COLUMN IF NOT EXISTS pending_event_slug text;