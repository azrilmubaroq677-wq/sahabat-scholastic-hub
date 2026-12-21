export const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const PERIODS = Array.from({ length: 12 }, (_, i) => i + 1);
export interface Lesson {
  id?: string;
  academic_year_id: string;
  class_id: string;
  day: number;
  period: number;
  subject_id: string;
  teacher_id: string;
  room: string;
}
export function conflicts(candidate: Lesson, rows: Lesson[]) {
  const matches = rows.filter((r) => r.id !== candidate.id || !candidate.id).filter((r) =>
    r.academic_year_id === candidate.academic_year_id && r.day === candidate.day && r.period === candidate.period);
  return matches.flatMap((r) => {
    const reasons: string[] = [];
    if (r.teacher_id === candidate.teacher_id) reasons.push("Guru sudah mengajar di jam ini");
    if (r.room.trim().toLowerCase() === candidate.room.trim().toLowerCase()) reasons.push("Ruangan sudah dipakai di jam ini");
    if (r.class_id === candidate.class_id) reasons.push("Kelas sudah memiliki pelajaran di jam ini");
    return reasons;
  });
}
export function generateSchedule(input: {
  yearId: string; classId: string; room: string; subjects: { id: string; name: string }[];
  teachers: { id: string; subject_ids: string[] }[]; existing: Lesson[];
}) {
  const rows: Lesson[] = [];
  const skipped: string[] = [];
  for (const subject of input.subjects) {
    if (input.existing.some((r) => r.academic_year_id === input.yearId && r.class_id === input.classId && r.subject_id === subject.id)) continue;
    const teachers = input.teachers.filter((t) => t.subject_ids.includes(subject.id));
    let placed = false;
    // Spread the simple draft across days before adding another period.
    for (let period = 1; period <= 8 && !placed; period++) {
      for (let day = 1; day <= 6 && !placed; day++) {
        for (const teacher of teachers) {
          const candidate: Lesson = { academic_year_id: input.yearId, class_id: input.classId, room: input.room.trim(), subject_id: subject.id, teacher_id: teacher.id, day, period };
          if (!conflicts(candidate, [...input.existing, ...rows]).length) { rows.push(candidate); placed = true; break; }
        }
      }
    }
    if (!placed) skipped.push(subject.name);
  }
  return { rows, skipped };
}
export function scheduleError(error: { message: string; code?: string }) {
  if (error.code === "23505") return "Jadwal bentrok: guru, ruangan, atau kelas sudah digunakan pada hari dan jam yang sama. Muat ulang jadwal lalu pilih waktu lain.";
  return error.message;
}
export function personalLessons(rows: Lesson[], role: "admin" | "guru" | "siswa", teacherIds: string[], classIds: string[]) {
  return rows.filter((row) => role === "admin" || (role === "guru" ? teacherIds.includes(row.teacher_id) : classIds.includes(row.class_id)));
}
