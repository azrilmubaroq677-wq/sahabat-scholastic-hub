import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, CalendarCheck, CalendarRange, School, UserSquare2, Users, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABEL, useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SIAKAD" },
      { name: "description", content: "Ringkasan data akademik sekolah." },
      { property: "og:title", content: "Dashboard — SIAKAD" },
      { property: "og:description", content: "Ringkasan data akademik sekolah." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Dashboard() {
  const me = useMe();
  const role = me.data?.role ?? "siswa";
  const year = useQuery({
    queryKey: ["active-year"],
    queryFn: async () => (await supabase.from("academic_years").select("name, semester").eq("is_active", true).maybeSingle()).data,
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="overflow-hidden rounded-2xl bg-gradient-primary p-6 text-primary-foreground md:p-8">
        <p className="text-sm text-primary-foreground/80">{ROLE_LABEL[role]}</p>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">Selamat datang, {me.data?.name}</h1>
        <p className="mt-2 flex items-center gap-2 text-sm text-primary-foreground/90">
          <CalendarRange className="size-4" />
          {year.data ? `Tahun Ajaran ${year.data.name} — Semester ${year.data.semester}` : "Belum ada tahun ajaran aktif"}
        </p>
      </div>
      {role === "admin" ? <AdminDashboard /> : <ComingSoon role={role} />}
    </div>
  );
}

function AdminDashboard() {
  const stats = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const c = (t: "students" | "teachers" | "classes" | "subjects") => supabase.from(t).select("id", { count: "exact", head: true });
      const [s, t, k, m] = await Promise.all([c("students"), c("teachers"), c("classes"), c("subjects")]);
      return { siswa: s.count ?? 0, guru: t.count ?? 0, kelas: k.count ?? 0, mapel: m.count ?? 0 };
    },
  });
  const att = useQuery({
    queryKey: ["dashboard-attendance"],
    queryFn: async () => {
      const days: Date[] = [];
      for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
      const first = days[0] ?? new Date();
      const { data } = await supabase.from("attendance").select("date, status").gte("date", ymd(first)).limit(5000);
      return days.map((d) => {
        const key = ymd(d);
        const rows = (data ?? []).filter((r) => r.date === key);
        const n = (s: string) => rows.filter((r) => r.status === s).length;
        return {
          hari: d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric" }),
          Hadir: n("hadir"), Sakit: n("sakit"), Izin: n("izin"), Alpa: n("alpa"),
        };
      });
    },
  });

  const cards = [
    { label: "Total Siswa", value: stats.data?.siswa, icon: Users, tone: "bg-secondary text-primary" },
    { label: "Total Guru", value: stats.data?.guru, icon: UserSquare2, tone: "bg-accent text-accent-foreground" },
    { label: "Jumlah Kelas", value: stats.data?.kelas, icon: School, tone: "bg-secondary text-primary" },
    { label: "Mata Pelajaran", value: stats.data?.mapel, icon: BookOpen, tone: "bg-accent text-accent-foreground" },
  ];
  const totals = (att.data ?? []).reduce((a, d) => ({ h: a.h + d.Hadir, all: a.all + d.Hadir + d.Sakit + d.Izin + d.Alpa }), { h: 0, all: 0 });
  const pct = totals.all ? Math.round((totals.h / totals.all) * 100) : 0;

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="flex items-center gap-4">
              <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${c.tone}`}><c.icon className="size-6" /></div>
              <div className="min-w-0">
                <p className="truncate text-sm text-muted-foreground">{c.label}</p>
                <p className="text-2xl font-bold">{c.value ?? "…"}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><CalendarCheck className="size-5 text-primary" /> Kehadiran 7 Hari Terakhir</CardTitle>
            <CardDescription>Jumlah siswa per status kehadiran setiap hari.</CardDescription>
          </div>
          <div className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground">Rata-rata hadir {pct}%</div>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={att.data ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="hari" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)" }} />
                <Legend />
                <Bar dataKey="Hadir" stackId="a" fill="var(--chart-2)" />
                <Bar dataKey="Sakit" stackId="a" fill="var(--chart-3)" />
                <Bar dataKey="Izin" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="Alpa" stackId="a" fill="var(--chart-4)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function ComingSoon({ role }: { role: "guru" | "siswa" | "admin" }) {
  const items = role === "guru"
    ? ["Jadwal mengajar", "Input nilai siswa", "Presensi kelas"]
    : ["Jadwal pelajaran", "Nilai & rapor", "Riwayat kehadiran"];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Sparkles className="size-5 text-success" /> Segera hadir</CardTitle>
        <CardDescription>Fitur berikut sedang disiapkan untuk Anda.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        {items.map((i) => <div key={i} className="rounded-xl border border-dashed p-4 text-sm font-medium">{i}</div>)}
      </CardContent>
    </Card>
  );
}
