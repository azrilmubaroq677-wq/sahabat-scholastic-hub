import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Camera, CameraOff, CheckCircle2, QrCode, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { StaffOnly } from "@/components/admin-only";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useMe } from "@/hooks/use-me";
import { ymd } from "@/lib/attendance";

export const Route = createFileRoute("/_authenticated/scan-presensi")({
  head: () => ({
    meta: [
      { title: "Scan Presensi — SIAKAD" },
      { name: "description", content: "Pindai QR kartu siswa untuk mencatat kehadiran." },
      { property: "og:title", content: "Scan Presensi — SIAKAD" },
      { property: "og:description", content: "Pindai QR kartu siswa untuk mencatat kehadiran." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

type Log = { id: number; ok: boolean; name: string; info: string };
const time = (d: Date) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

function Page() {
  const me = useMe();
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<Log[]>([]);
  const [manual, setManual] = useState("");
  const scanner = useRef<{ stop: () => Promise<void>; isScanning: boolean } | null>(null);
  const recent = useRef(new Map<string, number>());

  async function record(nisRaw: string) {
    const nis = nisRaw.trim();
    if (!nis) return;
    const last = recent.current.get(nis) ?? 0;
    if (Date.now() - last < 5000) return;
    recent.current.set(nis, Date.now());
    const add = (l: Omit<Log, "id">) => setLogs((x) => [{ ...l, id: Date.now() }, ...x].slice(0, 30));

    const { data: s } = await supabase.from("students").select("id, full_name, classes(name)").eq("nis", nis).maybeSingle();
    if (!s) { add({ ok: false, name: `NIS ${nis}`, info: "Siswa tidak ditemukan" }); toast.error("QR tidak dikenali"); return; }
    const today = ymd(new Date());
    const { data: ex } = await supabase.from("attendance").select("status, check_in_at").eq("student_id", s.id).eq("date", today).maybeSingle();
    if (ex?.check_in_at) {
      add({ ok: true, name: s.full_name, info: `Sudah tercatat pukul ${time(new Date(ex.check_in_at))}` });
      return;
    }
    const now = new Date();
    const { error } = await supabase.from("attendance").upsert(
      { student_id: s.id, date: today, status: "hadir", check_in_at: now.toISOString(), method: "qr", recorded_by: me.data?.id ?? null },
      { onConflict: "student_id,date" },
    );
    if (error) { add({ ok: false, name: s.full_name, info: "Gagal menyimpan" }); return; }
    add({ ok: true, name: s.full_name, info: `${s.classes?.name ?? ""} · Hadir pukul ${time(now)}` });
    toast.success(`${s.full_name} hadir`);
  }

  async function start() {
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const q = new Html5Qrcode("qr-reader");
      scanner.current = q;
      await q.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 } }, (t) => void record(t), () => {});
      setRunning(true);
    } catch {
      toast.error("Kamera tidak dapat dibuka. Pastikan izin kamera diberikan.");
    }
  }
  async function stop() {
    if (scanner.current?.isScanning) await scanner.current.stop();
    setRunning(false);
  }
  useEffect(() => () => { if (scanner.current?.isScanning) void scanner.current.stop(); }, []);

  function onManual(e: FormEvent) { e.preventDefault(); recent.current.delete(manual.trim()); void record(manual); setManual(""); }

  return (
    <StaffOnly>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground"><QrCode className="size-5" /></div>
          <div>
            <h1 className="text-2xl font-bold">Scan Presensi</h1>
            <p className="text-sm text-muted-foreground">Arahkan kamera ke QR code di kartu siswa. Jam masuk tercatat otomatis.</p>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-4">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                <div id="qr-reader" className="size-full [&_video]:size-full [&_video]:object-cover" />
                {!running && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                    <Camera className="size-12" /><p className="text-sm">Kamera belum aktif</p>
                  </div>
                )}
              </div>
              {running
                ? <Button variant="outline" className="w-full" onClick={() => void stop()}><CameraOff /> Matikan Kamera</Button>
                : <Button className="w-full" size="lg" onClick={() => void start()}><Camera /> Mulai Scan</Button>}
              <form onSubmit={onManual} className="flex gap-2">
                <Input placeholder="Atau ketik NIS lalu Enter" value={manual} onChange={(e) => setManual(e.target.value)} />
                <Button type="submit" variant="secondary">Catat</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Riwayat scan</CardTitle></CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">Belum ada siswa yang dipindai.</p>
              ) : (
                <ul className="space-y-2">
                  {logs.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 rounded-lg border p-3">
                      {l.ok ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : <XCircle className="size-5 shrink-0 text-destructive" />}
                      <div className="min-w-0"><p className="truncate font-medium">{l.name}</p><p className="text-xs text-muted-foreground">{l.info}</p></div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </StaffOnly>
  );
}
