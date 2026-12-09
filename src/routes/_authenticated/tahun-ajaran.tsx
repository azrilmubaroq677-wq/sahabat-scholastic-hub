import { createFileRoute } from "@tanstack/react-router";
import { CalendarRange } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminOnly } from "@/components/admin-only";
import { CrudPage, type Option } from "@/components/crud-page";

export const Route = createFileRoute("/_authenticated/tahun-ajaran")({
  head: () => ({
    meta: [
      { title: "Tahun Ajaran — SIAKAD" },
      { name: "description", content: "Kelola tahun ajaran dan semester." },
      { property: "og:title", content: "Tahun Ajaran — SIAKAD" },
      { property: "og:description", content: "Kelola tahun ajaran dan semester." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const SEM: Option[] = [{ value: "Ganjil", label: "Ganjil" }, { value: "Genap", label: "Genap" }];
const fmt = (d: unknown) => (d ? new Date(String(d)).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-");

function Page() {
  return (
    <AdminOnly>
      <CrudPage
        table="academic_years" title="Tahun Ajaran" singular="Tahun Ajaran" description="Atur tahun ajaran, semester, dan periode yang aktif."
        icon={<CalendarRange className="size-5" />} orderBy="start_date" searchKeys={["name", "semester"]}
        filters={[{ name: "semester", label: "Semester", options: SEM }]}
        columns={[
          { key: "name", label: "Tahun Ajaran", render: (r) => <span className="font-medium">{String(r["name"])}</span> },
          { key: "semester", label: "Semester" },
          { key: "start_date", label: "Periode", className: "hidden md:table-cell", render: (r) => `${fmt(r["start_date"])} – ${fmt(r["end_date"])}` },
          { key: "is_active", label: "Status", render: (r) => r["is_active"] ? <Badge className="bg-success text-success-foreground hover:bg-success">Aktif</Badge> : <Badge variant="outline">Tidak aktif</Badge> },
        ]}
        fields={[
          { name: "name", label: "Tahun Ajaran", required: true, placeholder: "contoh: 2026/2027" },
          { name: "semester", label: "Semester", type: "select", options: SEM, required: true },
          { name: "start_date", label: "Tanggal Mulai", type: "date" },
          { name: "end_date", label: "Tanggal Selesai", type: "date" },
          { name: "is_active", label: "Jadikan periode aktif", type: "boolean" },
        ]}
      />
    </AdminOnly>
  );
}
