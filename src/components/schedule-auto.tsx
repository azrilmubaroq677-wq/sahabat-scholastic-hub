import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { DAYS, generateSchedule, scheduleError } from "@/lib/schedule";
import type { ScheduleData } from "@/lib/schedule-data";
export function ScheduleAuto({ yearId, classId, data, onClose }: { yearId: string; classId: string; data: ScheduleData; onClose: () => void }) {
  const [room, setRoom] = useState(data.classes.find((c) => c.id === classId)?.name ?? "");
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const draft = useMemo(() => generateSchedule({ yearId, classId, room, subjects: data.subjects, teachers: data.teachers, existing: data.lessons }), [yearId, classId, room, data]);
  const save = useMutation({
    mutationFn: async () => {
      if (!draft.rows.length || !room.trim()) throw new Error("Belum ada pelajaran yang bisa dijadwalkan.");
      const result = await supabase.from("lesson_schedules").insert(draft.rows).select("id");
      if (result.error) throw new Error(scheduleError(result.error));
      if (result.data.length !== draft.rows.length) throw new Error("Jadwal belum berhasil disimpan seluruhnya.");
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["lesson-schedules"] }); toast.success(`${draft.rows.length} pelajaran berhasil dijadwalkan`); onClose(); },
    onError: (e) => setError(e.message),
  });
  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto"><DialogHeader><DialogTitle>Buat Jadwal Otomatis</DialogTitle><DialogDescription>{data.classes.find((c) => c.id === classId)?.name} · 1 jam per mata pelajaran · Senin–Sabtu · Jam 1–8</DialogDescription></DialogHeader>
    <div className="space-y-2"><Label htmlFor="auto-room">Ruangan</Label><Input id="auto-room" value={room} maxLength={80} onChange={(e) => { setRoom(e.target.value); setError(""); }} /></div>
    <div><p className="mb-2 text-sm font-semibold">{draft.rows.length} pelajaran baru · Jadwal lama tetap tersimpan</p><ul className="max-h-60 divide-y overflow-y-auto">{draft.rows.map((r) => <li key={r.subject_id} className="py-2 text-sm"><p className="font-medium">{data.subjects.find((s) => s.id === r.subject_id)?.name}</p><p className="text-muted-foreground">{DAYS[r.day - 1]} · Jam {r.period} · {data.teachers.find((t) => t.id === r.teacher_id)?.full_name}</p></li>)}</ul></div>
    {!!draft.skipped.length && <div role="status" className="rounded-md border border-border bg-muted p-3 text-sm"><p className="font-semibold">Belum terjadwal: {draft.skipped.join(", ")}</p><p className="mt-1 text-muted-foreground">Tidak ada guru pengampu atau slot bebas.</p></div>}
    {!draft.rows.length && !draft.skipped.length && <p className="text-sm text-muted-foreground">Semua mata pelajaran sudah terjadwal atau belum ada data mata pelajaran.</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <DialogFooter className="gap-2"><Button variant="outline" onClick={onClose} disabled={save.isPending}>Batal</Button><Button onClick={() => save.mutate()} disabled={save.isPending || !draft.rows.length || !room.trim()}>{save.isPending ? <Loader2 className="animate-spin" /> : <WandSparkles />}Simpan Jadwal Otomatis</Button></DialogFooter>
  </DialogContent></Dialog>;
}
