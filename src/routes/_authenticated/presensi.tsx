import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, ClipboardCheck, Inbox, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffOnly } from "@/components/admin-only";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClasses } from "@/hooks/use-classes";
import { useMe } from "@/hooks/use-me";
import { STATUSES, STATUS_LABEL, tally, ymd, type AttendanceStatus } from "@/lib/attendance";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/presensi")({
  head: () => ({
    meta: [
      { title: "Presensi Manual — SIAKAD" },
      { name: "description", content: "Catat kehadiran siswa per kelas." },
      { property: "og:title", content: "Presensi Manual — SIAKAD" },
      { property: "og:description", content: "Catat kehadiran siswa per kelas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const TONE: Record<AttendanceStatus, string> = {
  hadir: "bg-success text-success-foreground border-success",
  izin: "bg-primary text-primary-foreground border-primary",
  sakit: "bg-chart-3 text-foreground border-chart-3",
  alpa: "bg-destructive text-destructive-foreground border-destructive",
};

function Page() {
  const classes = useClasses();
  const me = useMe();
  const qc = useQueryClient();
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(ymd(new Date()));
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  useEffect(() => {
    const first = classes.data?.[0];
    if (!classId && first) setClassId(first.id);
  }, [classes.data, classId]);

  const data = useQuery({
    queryKey: ["presensi", classId, date],
    enabled: !!classId,
    queryFn: async () => {
      const { data: students } = await supabase.from("students").select("id, nis, full_name").eq("class_id", classId).order("full_name");
      const ids = (students ?? []).map((s) => s.id);
      const { data: att } = ids.length
        ? await supabase.from("attendance").select("student_id, status, check_in_at").eq("date", date).in("student_id", ids)
        : { data: [] };
      return { students: students ?? [], att: att ?? [] };
    },
  });

  useEffect(() => {
    const m: Record<string, AttendanceStatus> = {};
    for (const a of data.data?.att ?? []) m[a.student_id] = a.status as AttendanceStatus;
    setMarks(m);
  }, [data.data]);

  const save = useMutation({
    mutationFn: async () => {
      const rows = Object.entries(marks).map(([student_id, status]) => ({
        student_id, status, date, method: "manual", recorded_by: me.data?.id ?? null,
      }));
      if (!rows.length) throw new Error("Belum ada status yang dipilih");
      const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Presensi berhasil disimpan"); void qc.invalidateQueries(); },
    onError: (e) => toast.error("Gagal menyimpan: " + e.message),
  });

  const students = data.data?.students ?? [];
  const sum = tally(Object.values(marks));
  const checkIn = (id: string) => data.data?.att.find((a) => a.student_id === id)?.check_in_at;

  return (
    <StaffOnly>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground"><ClipboardCheck className="size-5" /></div>
          <div>
            <h1 className="text-2xl font-bold">Presensi Manual</h1>
            <p className="text-sm text-muted-foreground">Pilih kelas dan tanggal, lalu tandai kehadiran setiap siswa.</p>
          </div>
        </div>

        <Card className="grid gap-4 p-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Kelas</Label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
              <SelectContent>{classes.data?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tgl">Tanggal</Label>
            <Input id="tgl" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button variant="outline" className="w-full" onClick={() => setMarks(Object.fromEntries(students.map((s) => [s.id, "hadir" as const])))}>
              <CheckCheck /> Tandai semua Hadir
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATUSES.map((s) => (
            <Card key={s} className="gap-1 p-4">
              <p className="text-sm text-muted-foreground">{STATUS_LABEL[s]}</p>
              <p className="text-2xl font-bold">{sum[s]}</p>
            </Card>
          ))}
        </div>

        <Card className="gap-0 p-0">
          {data.isLoading ? (
            <div className="flex justify-center p-16"><Loader2 className="size-6 animate-spin text-primary" /></div>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center p-16 text-center">
              <Inbox className="size-10 text-muted-foreground" />
              <p className="mt-3 font-semibold">Belum ada siswa di kelas ini</p>
            </div>
          ) : (
            <ul className="divide-y">
              {students.map((s, i) => {
                const t = checkIn(s.id);
                return (
                  <li key={s.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{i + 1}. {s.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        NIS {s.nis}{t ? ` · Masuk ${new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : ""}
                      </p>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {STATUSES.map((st) => (
                        <button key={st} type="button" onClick={() => setMarks((m) => ({ ...m, [s.id]: st }))}
                          className={cn("rounded-lg border px-3 py-2 text-sm font-medium transition-colors", marks[s.id] === st ? TONE[st] : "bg-card hover:bg-muted")}>
                          {STATUS_LABEL[st]}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="sticky bottom-4 flex justify-end">
          <Button size="lg" onClick={() => save.mutate()} disabled={save.isPending || !students.length} className="shadow-lg">
            {save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Simpan Presensi
          </Button>
        </div>
      </div>
    </StaffOnly>
  );
}
