import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, DoorOpen, Plus, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { ScheduleEditor, ScheduleSelect } from "@/components/schedule-editor";
import { ScheduleAuto } from "@/components/schedule-auto";
import { scheduleOptions } from "@/lib/schedule-data";
import { DAYS, type Lesson } from "@/lib/schedule";

export const Route = createFileRoute("/_authenticated/jadwal")({
  head: () => ({ meta: [
    { title: "Jadwal Pelajaran — SIAKAD" },
    { name: "description", content: "Jadwal mingguan kelas, jadwal mengajar guru, dan jadwal siswa dengan deteksi bentrok." },
    { property: "og:title", content: "Jadwal Pelajaran — SIAKAD" },
    { property: "og:description", content: "Kelola jadwal pelajaran mingguan dan lihat jadwal pribadi di SIAKAD." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(scheduleOptions),
  component: Page,
});
function Page() {
  const { data } = useSuspenseQuery(scheduleOptions);
  const me = useMe();
  const admin = me.data?.role === "admin";
  const teacher = me.data?.role === "guru";
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [editor, setEditor] = useState<Lesson | null>(null);
  const [auto, setAuto] = useState(false);
  const yearId = selectedYear || data.years.find((y) => y.is_active)?.id || data.years[0]?.id || "";
  const allowedClasses = admin ? data.classes : data.classes.filter((c) => teacher
    ? data.lessons.some((l) => l.class_id === c.id && data.ownTeachers.includes(l.teacher_id))
    : data.ownClasses.includes(c.id));
  const classId = selectedClass || (teacher ? "all" : allowedClasses[0]?.id ?? "");
  const lessons = data.lessons.filter((l) => l.academic_year_id === yearId && (classId === "all" || l.class_id === classId)).filter((l) => admin || (teacher ? data.ownTeachers.includes(l.teacher_id) : data.ownClasses.includes(l.class_id)));
  const title = teacher ? "Jadwal Mengajar" : "Jadwal Pelajaran";
  const periodCount = Math.max(8, ...lessons.map((l) => l.period));
  const periods = Array.from({ length: periodCount }, (_, i) => i + 1);
  const blank = (day = 1, period = 1): Lesson => ({ academic_year_id: yearId, class_id: classId, day, period, subject_id: "", teacher_id: "", room: data.classes.find((c) => c.id === classId)?.name ?? "" });
  return <div className="mx-auto max-w-7xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><CalendarDays className="size-5" /></div><div><h1 className="text-2xl font-bold">{title}</h1><p className="text-sm text-muted-foreground">{teacher ? "Pelajaran yang Anda ampu setiap minggu." : admin ? "Jadwal mingguan setiap kelas." : "Jadwal mingguan kelas Anda."}</p></div></div>
      {admin && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!yearId || !classId} onClick={() => setAuto(true)}><WandSparkles />Buat Jadwal Otomatis</Button><Button disabled={!yearId || !classId} onClick={() => setEditor(blank())}><Plus />Tambah Jadwal</Button></div>}
    </div>
    <div className="flex flex-wrap items-end gap-4 border-y py-4"><div className="w-full sm:w-64"><ScheduleSelect label="Tahun ajaran / semester" value={yearId} options={data.years.map((y) => ({ value: y.id, label: `${y.name} · ${y.semester}` }))} onChange={setSelectedYear} /></div><div className="w-full sm:w-48"><ScheduleSelect label="Kelas" value={classId} options={[...(teacher ? [{ value: "all", label: "Semua kelas saya" }] : []), ...allowedClasses.map((c) => ({ value: c.id, label: c.name }))]} onChange={setSelectedClass} /></div><p className="pb-2 text-sm text-muted-foreground">{lessons.length} pelajaran per minggu</p></div>
    {!data.years.length ? <p className="py-10 text-center text-muted-foreground">Belum ada tahun ajaran. {admin ? "Tambahkan tahun ajaran terlebih dahulu." : "Hubungi Admin Sekolah."}</p> : !allowedClasses.length && !admin ? <div className="py-12 text-center"><CalendarDays className="mx-auto size-10 text-muted-foreground" /><p className="mt-3 font-semibold">{teacher ? "Belum ada jadwal mengajar" : "Akun belum terhubung ke kelas"}</p><p className="mt-1 text-sm text-muted-foreground">Hubungi Admin Sekolah untuk melengkapi data Anda.</p></div> : <>
      {!lessons.length && <p className="text-sm text-muted-foreground">Belum ada jadwal untuk kelas dan semester ini.</p>}
      <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[940px] table-fixed border-collapse"><thead><tr className="bg-muted"><th className="w-20 border-b p-3 text-left text-xs font-semibold">Jam ke-</th>{DAYS.map((day) => <th key={day} className="border-b border-l p-3 text-left text-sm font-semibold">{day}</th>)}</tr></thead><tbody>{periods.map((period) => <tr key={period}><th className="border-b bg-muted/40 p-3 align-top text-sm font-medium">{period}</th>{DAYS.map((day, index) => {
        const slots = lessons.filter((l) => l.day === index + 1 && l.period === period);
        return <td key={day} className="h-32 border-b border-l p-2 align-top">{slots.length ? <div className="space-y-2">{slots.map((l) => {
          const content = <><span className="block break-words text-sm font-semibold">{data.subjects.find((s) => s.id === l.subject_id)?.name}</span><span className="mt-1 block break-words text-xs text-muted-foreground">{data.teachers.find((t) => t.id === l.teacher_id)?.full_name}</span><span className="mt-2 flex items-start gap-1 text-xs text-accent-foreground"><DoorOpen className="size-3 shrink-0" /><span className="break-words">{l.room}</span></span>{teacher && <span className="mt-1 block text-xs font-medium">{data.classes.find((c) => c.id === l.class_id)?.name}</span>}</>;
          return admin ? <Button key={l.id} variant="ghost" className="h-auto w-full justify-start whitespace-normal rounded-md border-l-2 border-primary bg-primary/5 p-2 text-left" aria-label={`Ubah ${data.subjects.find((s) => s.id === l.subject_id)?.name}, ${day}, jam ${period}`} onClick={() => setEditor(l)}><span className="block w-full">{content}</span></Button> : <div key={l.id} className="rounded-md border-l-2 border-primary bg-primary/5 p-2">{content}</div>;
        })}</div> : admin && classId && yearId ? <Button variant="ghost" className="h-24 w-full text-muted-foreground" title={`Tambah pelajaran ${day}, jam ${period}`} aria-label={`Tambah pelajaran ${day}, jam ${period}`} onClick={() => setEditor(blank(index + 1, period))}><Plus className="size-4" /></Button> : <span className="block p-2 text-center text-muted-foreground">—</span>}</td>;
      })}</tr>)}</tbody></table></div>
    </>}
    {admin && editor && <ScheduleEditor initial={editor} data={data} onClose={() => setEditor(null)} />}
    {admin && auto && <ScheduleAuto yearId={yearId} classId={classId} data={data} onClose={() => setAuto(false)} />}
  </div>;
}
