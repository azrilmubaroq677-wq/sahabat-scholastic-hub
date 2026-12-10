ALTER TABLE public.attendance ADD COLUMN check_in_at timestamptz;
ALTER TABLE public.attendance ADD COLUMN method text NOT NULL DEFAULT 'manual';
ALTER TABLE public.attendance ADD COLUMN recorded_by uuid;
CREATE POLICY "guru insert attendance" ON public.attendance FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'guru')));
CREATE POLICY "guru update attendance" ON public.attendance FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'guru'))) WITH CHECK ((select public.has_role((select auth.uid()),'guru')));