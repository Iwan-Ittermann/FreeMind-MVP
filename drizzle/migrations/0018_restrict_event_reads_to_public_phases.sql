DROP POLICY "Events are readable" ON public.events;
CREATE POLICY "Public event phases are readable" ON public.events FOR SELECT TO anon USING (phase IN ('preregistration', 'live', 'ended'));
CREATE POLICY "Published events or admin read" ON public.events FOR SELECT TO authenticated USING (phase IN ('preregistration', 'live', 'ended') OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
COMMENT ON POLICY "Public event phases are readable" ON public.events IS 'Public visitors can read announced, live and ended events, never drafts or unknown phases.';
COMMENT ON POLICY "Published events or admin read" ON public.events IS 'Signed-in visitors see public phases; admins additionally see drafts and unknown phases.';