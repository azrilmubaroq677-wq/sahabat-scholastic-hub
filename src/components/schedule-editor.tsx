import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { conflicts, DAYS, PERIODS, scheduleError, type Lesson } from "@/lib/schedule";
import type { ScheduleData } from "@/lib/schedule-data";
export function ScheduleSelect({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  return <div className="space-y-2"><Label>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger className="w-full" aria-label={label}><SelectValue placeholder={`Pilih ${label.toLowerCase()}`} /></SelectTrigger><SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export function ScheduleEditor({ initial, data, onClose }: { initial: Lesson; data: ScheduleData; onClose: () => void }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const qc = useQueryClient();
  const warnings = [...new Set(conflicts(form, data.lessons))];
  const change = (key: keyof Lesson, value: string | number) => { setForm((f) => ({ ...f, [key]: value })); setError(""); };
  const save = useMutation({
    mutationFn: async (remove: boolean) => {
      if (!remove && warnings.length) throw new Error(warnings.join(". "));
      const { id, ...values } = form;
      const result = remove && id ? await supabase.from("lesson_schedules").delete().eq("id", id).select("id")
        : id ? await supabase.from("lesson_schedules").update({ ...values, room: values.room.trim() }).eq("id", id).select("id")
        : await supabase.from("lesson_schedules").insert({ ...values, room: values.room.trim() }).select("id");
      if (result.error) throw new Error(scheduleError(result.error));
      if (!result.data?.length) throw new Error("Jadwal tidak dapat diubah. Muat ulang dan periksa akses Anda.");
    },
    onSuccess: async (_, remove) => { await qc.invalidateQueries({ queryKey: ["lesson-schedules"] }); toast.success(remove ? "Jadwal dihapus" : "Jadwal disimpan"); onClose(); },
    onError: (e) => setError(e.message),
  });
  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}><DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto"><DialogHeader><DialogTitle>{form.id ? "Ubah Jadwal" : "Tambah Jadwal"}</DialogTitle><DialogDescription>{data.classes.find((c) => c.id === form.class_id)?.name} · {data.years.find((y) => y.id === form.academic_year_id)?.name}</DialogDescription></DialogHeader>
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(false); }} className="space-y-4">
      <div className="grid grid-cols-2 gap-4"><ScheduleSelect label="Hari" value={String(form.day)} options={DAYS.map((label, i) => ({ value: String(i + 1), label }))} onChange={(v) => change("day", Number(v))} /><ScheduleSelect label="Jam ke-" value={String(form.period)} options={PERIODS.map((p) => ({ value: String(p), label: String(p) }))} onChange={(v) => change("period", Number(v))} /></div>
      <ScheduleSelect label="Mata pelajaran" value={form.subject_id} options={data.subjects.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => change("subject_id", v)} />
      <ScheduleSelect label="Guru" value={form.teacher_id} options={data.teachers.map((t) => ({ value: t.id, label: t.full_name }))} onChange={(v) => change("teacher_id", v)} />
      <div className="space-y-2"><Label htmlFor="lesson-room">Ruangan</Label><Input id="lesson-room" value={form.room} maxLength={80} required onChange={(e) => change("room", e.target.value)} /></div>
      {!!warnings.length && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"><p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Jadwal bentrok</p><ul className="mt-1 list-inside list-disc">{warnings.map((w) => <li key={w}>{w}</li>)}</ul></div>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {confirmDelete && <p className="text-sm text-destructive">Hapus pelajaran ini dari jadwal mingguan?</p>}
      <DialogFooter className="gap-2">{form.id && <Button type="button" variant="destructive" disabled={save.isPending} onClick={() => confirmDelete ? save.mutate(true) : setConfirmDelete(true)}><Trash2 />{confirmDelete ? "Ya, hapus" : "Hapus"}</Button>}<Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>Batal</Button><Button type="submit" disabled={save.isPending || !!warnings.length || !form.subject_id || !form.teacher_id || !form.room.trim()}>{save.isPending ? <Loader2 className="animate-spin" /> : <Save />}Simpan</Button></DialogFooter>
    </form></DialogContent></Dialog>;
}
