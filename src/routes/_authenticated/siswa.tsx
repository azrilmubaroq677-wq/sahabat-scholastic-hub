import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminOnly } from "@/components/admin-only";
import { CrudPage, type Option } from "@/components/crud-page";
import { useOptions } from "@/hooks/use-options";

export const Route = createFileRoute("/_authenticated/siswa")({
  head: () => ({
    meta: [
      { title: "Data Siswa — SIAKAD" },
      { name: "description", content: "Kelola data siswa sekolah." },
      { property: "og:title", content: "Data Siswa — SIAKAD" },
      { property: "og:description", content: "Kelola data siswa sekolah." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const GENDER: Option[] = [{ value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }];

function Page() {
  const classes = useOptions("classes", (r) => String(r["name"]), "name");
  const accounts = useOptions("profiles", (r) => `${String(r["full_name"] || "Pengguna")} · ${String(r["email"] || "")}`, "full_name");
  const opts = classes.data ?? [];
  const className = (id: unknown) => opts.find((o) => o.value === id)?.label ?? "-";
  return (
    <AdminOnly>
      <CrudPage
        table="students" title="Data Siswa" singular="Siswa" description="Daftar seluruh siswa beserta data orang tua."
        icon={<Users className="size-5" />} orderBy="full_name"
        searchKeys={["full_name", "nis", "nisn", "parent_name"]}
        filters={[{ name: "class_id", label: "Kelas", options: opts }, { name: "gender", label: "Jenis Kelamin", options: GENDER }]}
        columns={[
          { key: "nis", label: "NIS" },
          { key: "nisn", label: "NISN", className: "hidden lg:table-cell" },
          { key: "full_name", label: "Nama", render: (r) => <span className="font-medium">{String(r["full_name"])}</span> },
          { key: "gender", label: "L/P", render: (r) => String(r["gender"]) },
          { key: "class_id", label: "Kelas", render: (r) => <Badge variant="secondary">{className(r["class_id"])}</Badge> },
          { key: "parent_name", label: "Orang Tua", className: "hidden md:table-cell" },
          { key: "phone", label: "Kontak", className: "hidden xl:table-cell" },
        ]}
        fields={[
          { name: "nis", label: "NIS", required: true },
          { name: "nisn", label: "NISN" },
          { name: "full_name", label: "Nama Lengkap", required: true },
          { name: "gender", label: "Jenis Kelamin", type: "select", options: GENDER, required: true },
          { name: "class_id", label: "Kelas", type: "select", options: opts },
          { name: "birth_date", label: "Tanggal Lahir", type: "date" },
          { name: "parent_name", label: "Nama Orang Tua" },
          { name: "phone", label: "Kontak", placeholder: "08xxxxxxxxxx" },
          { name: "user_id", label: "Akun pengguna", type: "select", options: accounts.data ?? [] },
        ]}
      />
    </AdminOnly>
  );
}
