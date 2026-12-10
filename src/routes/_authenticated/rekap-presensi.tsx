import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import { BarChart3, Download, Loader2, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StaffOnly } from "@/components/admin-only";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClasses } from "@/hooks/use-classes";
import { monthRange, tally, type Tally } from "@/lib/attendance";

export const Route = createFileRoute("/_authenticated/rekap-presensi")({
  head: () => ({
    meta: [
      { title: "Rekap Kehadiran — SIAKAD" },
      { name: "description", content: "Rekap kehadiran per siswa, per kelas, dan per bulan." },
      { property: "og:title", content: "Rekap Kehadiran — SIAKAD" },
      { property: "og:description", content: "Rekap kehadiran per siswa, per kelas, dan per bulan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const ALL = "__all__";

function pctBadge(p: number) {
  const cls = p >= 90 ? "bg-success text-success-foreground" : p >= 75 ? "bg-chart-3 text-foreground" : "bg-destructive text-destructive-foreground";
  return <Badge className={cls}>{p}%</Badge>;
}

function Page() {
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const [classId, setClassId] = useState(ALL);
  const [q, setQ] = useState("");
  const classes = useClasses();

  const data = useQuery({
    queryKey: ["rekap", month],
    queryFn: async () => {
      const { from, to } = monthRange(month);
      const [st, at] = await Promise.all([
        supabase.from("students").select("id, nis, full_name, class_id").order("full_name"),
        supabase.from("attendance").select("student_id, status").gte("date", from).lte("date", to).limit(20000),
      ]);
      return { students: st.data ?? [], att: at.data ?? [] };
    },
  });

  const className = (id: string | null) => classes.data?.find((c) => c.id === id)?.name ?? "-";

  const perStudent = useMemo(() => {
    const by = new Map<string, string[]>();
    for (const a of data.data?.att ?? []) by.set(a.student_id, [...(by.get(a.student_id) ?? []), a.status]);
    const term = q.toLowerCase();
    return (data.data?.students ?? [])
      .filter((s) => classId === ALL || s.class_id === classId)
      .filter((s) => !term || s.full_name.toLowerCase().includes(term) || s.nis.includes(term))
      .map((s) => ({ ...s, t: tally(by.get(s.id) ?? []) }));
  }, [data.data, classId, q]);

  const perClass = useMemo(() => {
    const sMap = new Map((data.data?.students ?? []).map((s) => [s.id, s.class_id]));
    const by = new Map<string, string[]>();
    for (const a of data.data?.att ?? []) {
      const c = sMap.get(a.student_id) ?? "";
      by.set(c, [...(by.get(c) ?? []), a.status]);
    }
    return (classes.data ?? []).map((c) => ({
      ...c, jumlah: (data.data?.students ?? []).filter((s) => s.class_id === c.id).length, t: tally(by.get(c.id) ?? []),
    }));
  }, [data.data, classes.data]);

  const cols = (t: Tally) => ({ Hadir: t.hadir, Izin: t.izin, Sakit: t.sakit, Alpa: t.alpa, "Total Hari": t.total, "% Hadir": t.pct });
  function exportXlsx() {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(perStudent.map((s) => ({ NIS: s.nis, Nama: s.full_name, Kelas: className(s.class_id), ...cols(s.t) }))), "Per Siswa");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(perClass.map((c) => ({ Kelas: c.name, "Jumlah Siswa": c.jumlah, ...cols(c.t) }))), "Per Kelas");
    XLSX.writeFile(wb, `rekap-kehadiran-${month}.xlsx`);
  }

  const counts = (t: Tally) => (<>
    <TableCell className="text-center">{t.hadir}</TableCell><TableCell className="text-center">{t.izin}</TableCell>
    <TableCell className="text-center">{t.sakit}</TableCell><TableCell className="text-center">{t.alpa}</TableCell>
    <TableCell className="text-center">{pctBadge(t.pct)}</TableCell>
  </>);
  const heads = ["Hadir", "Izin", "Sakit", "Alpa", "% Hadir"].map((h) => <TableHead key={h} className="text-center">{h}</TableHead>);

  return (
    <StaffOnly>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground"><BarChart3 className="size-5" /></div>
            <div>
              <h1 className="text-2xl font-bold">Rekap Kehadiran</h1>
              <p className="text-sm text-muted-foreground">Ringkasan kehadiran bulanan per siswa dan per kelas.</p>
            </div>
          </div>
          <Button onClick={exportXlsx} disabled={!data.data}><Download /> Ekspor Excel</Button>
        </div>

        <Card className="grid gap-4 p-4 sm:grid-cols-3">
          <div className="space-y-2"><Label htmlFor="bulan">Bulan</Label><Input id="bulan" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></div>
          <div className="space-y-2">
            <Label>Kelas</Label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua kelas</SelectItem>
                {classes.data?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cari">Cari siswa</Label>
            <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="cari" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama atau NIS" /></div>
          </div>
        </Card>

        {data.isLoading ? <div className="flex justify-center p-16"><Loader2 className="size-6 animate-spin text-primary" /></div> : (
          <Tabs defaultValue="siswa">
            <TabsList><TabsTrigger value="siswa">Per Siswa</TabsTrigger><TabsTrigger value="kelas">Per Kelas</TabsTrigger></TabsList>
            <TabsContent value="siswa">
              <Card className="overflow-x-auto p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>NIS</TableHead><TableHead>Nama</TableHead><TableHead>Kelas</TableHead>{heads}</TableRow></TableHeader>
                  <TableBody>
                    {perStudent.length === 0 ? <TableRow><TableCell colSpan={8} className="py-12 text-center text-muted-foreground">Tidak ada data untuk filter ini.</TableCell></TableRow>
                      : perStudent.map((s) => (
                        <TableRow key={s.id}><TableCell>{s.nis}</TableCell><TableCell className="font-medium">{s.full_name}</TableCell><TableCell>{className(s.class_id)}</TableCell>{counts(s.t)}</TableRow>
                      ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
            <TabsContent value="kelas">
              <Card className="overflow-x-auto p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Kelas</TableHead><TableHead className="text-center">Siswa</TableHead>{heads}</TableRow></TableHeader>
                  <TableBody>
                    {perClass.map((c) => (
                      <TableRow key={c.id}><TableCell className="font-medium">{c.name}</TableCell><TableCell className="text-center">{c.jumlah}</TableCell>{counts(c.t)}</TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </StaffOnly>
  );
}
