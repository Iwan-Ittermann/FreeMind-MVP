CREATE TABLE public.question_vote_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.question_vote_rounds TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.question_vote_rounds TO authenticated;
GRANT ALL ON public.question_vote_rounds TO service_role;
ALTER TABLE public.question_vote_rounds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vote rounds are readable" ON public.question_vote_rounds FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert vote rounds" ON public.question_vote_rounds FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update vote rounds" ON public.question_vote_rounds FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete vote rounds" ON public.question_vote_rounds FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX question_vote_rounds_starts_idx ON public.question_vote_rounds (starts_at DESC);

CREATE TABLE public.question_vote_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES public.question_vote_rounds(id) ON DELETE CASCADE,
  text_de text NOT NULL,
  text_en text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.question_vote_options TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.question_vote_options TO authenticated;
GRANT ALL ON public.question_vote_options TO service_role;
ALTER TABLE public.question_vote_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Vote options are readable" ON public.question_vote_options FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert vote options" ON public.question_vote_options FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update vote options" ON public.question_vote_options FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete vote options" ON public.question_vote_options FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX question_vote_options_round_idx ON public.question_vote_options (round_id, position);

CREATE TABLE public.question_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES public.question_vote_rounds(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES public.question_vote_options(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  net_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (round_id, ip_hash)
);
GRANT ALL ON public.question_votes TO service_role;
ALTER TABLE public.question_votes ENABLE ROW LEVEL SECURITY;
CREATE INDEX question_votes_option_idx ON public.question_votes (option_id);