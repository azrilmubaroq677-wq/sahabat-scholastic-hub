CREATE TABLE public.lesson_schedules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 academic_year_id uuid NOT NULL REFERENCES public.academic_years(id),
 class_id uuid NOT NULL REFERENCES public.classes(id),
 day integer NOT NULL CHECK (day BETWEEN 1 AND 6),
 period integer NOT NULL CHECK (period BETWEEN 1 AND 12),
 subject_id uuid NOT NULL REFERENCES public.subjects(id),
 teacher_id uuid NOT NULL REFERENCES public.teachers(id),
 room text NOT NULL CHECK (length(btrim(room)) BETWEEN 1 AND 80),
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT schedule_class_slot UNIQUE (academic_year_id, day, period, class_id),
 CONSTRAINT schedule_teacher_slot UNIQUE (academic_year_id, day, period, teacher_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_schedules TO authenticated;
GRANT ALL ON public.lesson_schedules TO service_role;
ALTER TABLE public.lesson_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own lesson schedules" ON public.lesson_schedules FOR SELECT TO authenticated USING (
 (select public.has_role((select auth.uid()), 'admin'))
 OR teacher_id IN (SELECT id FROM public.teachers WHERE user_id = (select auth.uid()))
 OR class_id IN (SELECT class_id FROM public.students WHERE user_id = (select auth.uid()))
);
CREATE POLICY "admin insert lesson schedules" ON public.lesson_schedules FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin update lesson schedules" ON public.lesson_schedules FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "admin delete lesson schedules" ON public.lesson_schedules FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE UNIQUE INDEX schedule_room_slot ON public.lesson_schedules (academic_year_id, day, period, lower(btrim(room)));
CREATE INDEX lesson_schedules_class_idx ON public.lesson_schedules (class_id, academic_year_id);
CREATE INDEX lesson_schedules_teacher_idx ON public.lesson_schedules (teacher_id, academic_year_id);
CREATE INDEX lesson_schedules_subject_idx ON public.lesson_schedules (subject_id);
CREATE INDEX teachers_user_id_idx ON public.teachers (user_id);
CREATE INDEX students_user_id_idx ON public.students (user_id);