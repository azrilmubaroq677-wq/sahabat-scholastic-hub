import { describe, expect, it } from "vitest";
import { conflicts, generateSchedule, personalLessons, type Lesson } from "@/lib/schedule";
const base: Lesson = { id: "a", academic_year_id: "2026-ganjil", class_id: "7A", day: 1, period: 1, subject_id: "mtk", teacher_id: "guru-1", room: "Ruang 1" };
const candidate = (changes: Partial<Lesson>): Lesson => ({ ...base, id: "b", class_id: "7B", teacher_id: "guru-2", room: "Ruang 2", ...changes });
describe("jadwal pelajaran", () => {
  it("guru melihat hanya jadwal mengajarnya", () => {
    expect(personalLessons([base, candidate({})], "guru", ["guru-1"], ["7B"])).toEqual([base]);
  });
  it("siswa melihat hanya jadwal kelasnya", () => {
    expect(personalLessons([base, candidate({})], "siswa", ["guru-1"], ["7B"])).toEqual([candidate({})]);
    expect(personalLessons([base], "siswa", [], [])).toEqual([]);
  });
  it("admin dapat melihat semua jadwal", () => {
    expect(personalLessons([base, candidate({})], "admin", [], [])).toHaveLength(2);
  });
  it("memperingatkan guru yang sama pada hari dan jam ke yang sama", () => {
    expect(conflicts(candidate({ teacher_id: "guru-1" }), [base])).toContain("Guru sudah mengajar di jam ini");
    expect(conflicts(candidate({ teacher_id: "guru-1", period: 2 }), [base])).toEqual([]);
  });
  it("memperingatkan ruangan sama termasuk beda huruf dan spasi tepi", () => {
    expect(conflicts(candidate({ room: " ruang 1 " }), [base])).toContain("Ruangan sudah dipakai di jam ini");
    expect(conflicts(candidate({ room: "Ruang 1", day: 2 }), [base])).toEqual([]);
  });
  it("tidak mengizinkan kelas punya dua pelajaran dalam satu slot", () => {
    expect(conflicts(candidate({ class_id: "7A" }), [base])).toContain("Kelas sudah memiliki pelajaran di jam ini");
  });
  it("mengabaikan diri sendiri saat mengubah dan membedakan semester", () => {
    expect(conflicts(base, [base])).toEqual([]);
    expect(conflicts(candidate({ teacher_id: "guru-1", academic_year_id: "2026-genap" }), [base])).toEqual([]);
  });
  it("menyusun jadwal otomatis tanpa bentrok dan melaporkan mapel tanpa guru", () => {
    const result = generateSchedule({ yearId: base.academic_year_id, classId: "7B", room: "Ruang 1", subjects: [{ id: "mtk", name: "Matematika" }, { id: "ipa", name: "IPA" }], teachers: [{ id: "guru-1", subject_ids: ["mtk"] }], existing: [base] });
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ day: 2, period: 1, class_id: "7B", teacher_id: "guru-1" });
    expect(result.skipped).toEqual(["IPA"]);
    for (const row of result.rows) expect(conflicts(row, [base])).toEqual([]);
  });
  it("mempertahankan jadwal lama dan tidak menggandakan mapel", () => {
    expect(generateSchedule({ yearId: base.academic_year_id, classId: "7A", room: "Ruang 1", subjects: [{ id: "mtk", name: "Matematika" }], teachers: [{ id: "guru-1", subject_ids: ["mtk"] }], existing: [base] }).rows).toEqual([]);
  });
});
