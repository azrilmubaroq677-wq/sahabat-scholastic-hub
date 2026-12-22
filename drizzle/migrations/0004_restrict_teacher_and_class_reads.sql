DROP POLICY "admin teachers" ON public.teachers;
DROP POLICY "read teachers" ON public.teachers;
CREATE POLICY "read teachers" ON public.teachers FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) OR user_id = (select auth.uid()));
CREATE POLICY "admin insert teachers" ON public.teachers FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin update teachers" ON public.teachers FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin delete teachers" ON public.teachers FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
DROP POLICY "admin classes" ON public.classes;
DROP POLICY "read classes" ON public.classes;
CREATE POLICY "read classes" ON public.classes FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) OR (select public.has_role((select auth.uid()), 'guru')) OR id IN (SELECT s.class_id FROM public.students s WHERE s.user_id = (select auth.uid())));
CREATE POLICY "admin insert classes" ON public.classes FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin update classes" ON public.classes FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin delete classes" ON public.classes FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE FUNCTION public.schedule_teacher_names() RETURNS TABLE(id uuid, full_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT t.id, t.full_name FROM public.teachers t
 WHERE (select auth.uid()) IS NOT NULL AND (
 (select public.has_role((select auth.uid()), 'admin')) OR
 (select public.has_role((select auth.uid()), 'guru')) OR
 t.user_id = (select auth.uid()) OR
 t.id IN (SELECT ls.teacher_id FROM public.lesson_schedules ls WHERE ls.class_id IN (SELECT s.class_id FROM public.students s WHERE s.user_id = (select auth.uid()))) OR
 t.id IN (SELECT c.homeroom_teacher_id FROM public.classes c WHERE c.id IN (SELECT s.class_id FROM public.students s WHERE s.user_id = (select auth.uid())))
 ) ORDER BY t.full_name, t.id;
$$;
REVOKE ALL ON FUNCTION public.schedule_teacher_names() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.schedule_teacher_names() TO authenticated, service_role;
COMMENT ON FUNCTION public.schedule_teacher_names() IS 'Authorized timetable name directory only; never returns teacher contact or account details.';