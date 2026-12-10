import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { GraduationCap, IdCard, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminOnly } from "@/components/admin-only";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClasses } from "@/hooks/use-classes";

export const Route = createFileRoute("/_authenticated/kartu-siswa")({
  head: () => ({
    meta: [
      { title: "Kartu Siswa — SIAKAD" },
      { name: "description", content: "Cetak kartu siswa dengan QR code untuk presensi." },
      { property: "og:title", content: "Kartu Siswa — SIAKAD" },
      { property: "og:description", content: "Cetak kartu siswa dengan QR code untuk presensi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const classes = useClasses();
  const [classId, setClassId] = useState("");
  useEffect(() => { const f = classes.data?.[0]; if (!classId && f) setClassId(f.id); }, [classes.data, classId]);
  const students = useQuery({
    queryKey: ["kartu", classId],
    enabled: !!classId,
    queryFn: async () => (await supabase.from("students").select("id, nis, nisn, full_name, classes(name)").eq("class_id", classId).order("full_name")).data ?? [],
  });

  return (
    <AdminOnly>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 print:hidden sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground"><IdCard className="size-5" /></div>
            <div>
              <h1 className="text-2xl font-bold">Kartu Siswa</h1>
              <p className="text-sm text-muted-foreground">Setiap kartu memuat QR code berisi NIS untuk Scan Presensi.</p>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="space-y-2">
              <Label>Kelas</Label>
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger className="w-40"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                <SelectContent>{classes.data?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button onClick={() => window.print()}><Printer /> Cetak</Button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-3">
          {students.data?.map((s) => (
            <div key={s.id} className="break-inside-avoid overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="flex items-center gap-2 bg-gradient-primary px-4 py-2 text-primary-foreground">
                <GraduationCap className="size-4" /><span className="text-xs font-semibold tracking-wide">KARTU PELAJAR</span>
              </div>
              <div className="flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-bold leading-tight">{s.full_name}</p>
                  <p className="text-xs text-muted-foreground">NIS: <span className="font-mono">{s.nis}</span></p>
                  <p className="text-xs text-muted-foreground">NISN: <span className="font-mono">{s.nisn ?? "-"}</span></p>
                  <p className="text-xs text-muted-foreground">Kelas: {s.classes?.name ?? "-"}</p>
                </div>
                <QRCodeSVG value={s.nis} size={88} className="shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminOnly>
  );
}
