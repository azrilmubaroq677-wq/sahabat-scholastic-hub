import { createFileRoute } from "@tanstack/react-router";
import { School } from "lucide-react";
import { AdminOnly } from "@/components/admin-only";
import { CrudPage, type Option } from "@/components/crud-page";
import { useOptions } from "@/hooks/use-options";

export const Route = createFileRoute("/_authenticated/kelas")({
  head: () => ({
    meta: [
      { title: "Kelas — SIAKAD" },
      { name: "description", content: "Kelola data kelas dan wali kelas." },
      { property: "og:title", content: "Kelas — SIAKAD" },
      { property: "og:description", content: "Kelola data kelas dan wali kelas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});


function Page() {
  const teachers = useOptions("teachers", (r) => String(r["full_name"]), "full_name");
  const years = useOptions("academic_years", (r) => `${String(r["name"])} ${String(r["semester"])}`, "name");
  const t = teachers.data ?? [];
  const y = years.data ?? [];
  const find = (list: Option[], id: unknown) => list.find((o) => o.value === id)?.label ?? "-";
  return (
    <AdminOnly>
      <CrudPage
        table="classes" title="Kelas" singular="Kelas" description="Daftar rombongan belajar dan wali kelasnya."
        icon={<School className="size-5" />} orderBy="name" searchKeys={["name"]}
        columns={[
          { key: "name", label: "Nama Kelas", render: (r) => <span className="font-medium">{String(r["name"])}</span> },
          { key: "grade_level", label: "Tingkat" },
          { key: "homeroom_teacher_id", label: "Wali Kelas", render: (r) => find(t, r["homeroom_teacher_id"]) },
          { key: "academic_year_id", label: "Tahun Ajaran", className: "hidden md:table-cell", render: (r) => find(y, r["academic_year_id"]) },
        ]}
        fields={[
          { name: "name", label: "Nama Kelas", required: true, placeholder: "contoh: VII-A" },
          { name: "grade_level", label: "Tingkat", type: "number", required: true },
          { name: "homeroom_teacher_id", label: "Wali Kelas", type: "select", options: t },
          { name: "academic_year_id", label: "Tahun Ajaran", type: "select", options: y },
        ]}
      />
    </AdminOnly>
  );
}
