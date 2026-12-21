import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
export const scheduleOptions = queryOptions({
  queryKey: ["lesson-schedules"],
  queryFn: async () => {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) throw new Error("Silakan masuk kembali.");
    const uid = auth.user.id;
    const [classes, subjects, teachers, years, students] = await Promise.all([
      supabase.from("classes").select("id,name,academic_year_id").order("name"),
      supabase.from("subjects").select("id,name").order("name"),
      supabase.from("teachers").select("id,full_name,subject_ids,user_id").order("full_name"),
      supabase.from("academic_years").select("id,name,semester,is_active").order("created_at", { ascending: false }),
      supabase.from("students").select("class_id").eq("user_id", uid),
    ]);
    for (const result of [classes, subjects, teachers, years, students]) if (result.error) throw new Error(result.error.message);
    const lessons: Tables<"lesson_schedules">[] = [];
    for (let start = 0; ; start += 1000) {
      const result = await supabase.from("lesson_schedules").select("*").order("id").range(start, start + 999);
      if (result.error) throw new Error(result.error.message);
      lessons.push(...result.data);
      if (result.data.length < 1000) break;
    }
    return { lessons, classes: classes.data ?? [], subjects: subjects.data ?? [], teachers: teachers.data ?? [], years: years.data ?? [], ownClasses: (students.data ?? []).flatMap((s) => s.class_id ? [s.class_id] : []), ownTeachers: (teachers.data ?? []).filter((t) => t.user_id === uid).map((t) => t.id) };
  },
});
export type ScheduleData = Awaited<ReturnType<NonNullable<typeof scheduleOptions.queryFn>>>;
