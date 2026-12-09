import { createFileRoute } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminOnly } from "@/components/admin-only";
import { CrudPage, type Option } from "@/components/crud-page";

export const Route = createFileRoute("/_authenticated/mata-pelajaran")({
  head: () => ({
    meta: [
      { title: "Mata Pelajaran — SIAKAD" },
      { name: "description", content: "Kelola daftar mata pelajaran." },
      { property: "og:title", content: "Mata Pelajaran — SIAKAD" },
      { property: "og:description", content: "Kelola daftar mata pelajaran." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const CATS: Option[] = ["Wajib", "Peminatan", "Muatan Lokal", "Ekstrakurikuler"].map((c) => ({ value: c, label: c }));

function Page() {
  return (
    <AdminOnly>
      <CrudPage
        table="subjects" title="Mata Pelajaran" singular="Mata Pelajaran" description="Daftar mata pelajaran yang diajarkan."
        icon={<BookOpen className="size-5" />} orderBy="name" searchKeys={["name", "code"]}
        filters={[{ name: "category", label: "Kategori", options: CATS }]}
        columns={[
          { key: "code", label: "Kode", render: (r) => <span className="font-mono text-sm">{String(r["code"])}</span> },
          { key: "name", label: "Nama", render: (r) => <span className="font-medium">{String(r["name"])}</span> },
          { key: "category", label: "Kategori", render: (r) => <Badge variant="secondary">{String(r["category"])}</Badge> },
        ]}
        fields={[
          { name: "code", label: "Kode", required: true, placeholder: "contoh: MTK" },
          { name: "name", label: "Nama Mata Pelajaran", required: true },
          { name: "category", label: "Kategori", type: "select", options: CATS, required: true },
        ]}
      />
    </AdminOnly>
  );
}
