import { createFileRoute } from "@tanstack/react-router";
import { UserSquare2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminOnly } from "@/components/admin-only";
import { CrudPage, type Option } from "@/components/crud-page";
import { useOptions } from "@/hooks/use-options";

export const Route = createFileRoute("/_authenticated/guru")({
  head: () => ({
    meta: [
      { title: "Data Guru — SIAKAD" },
      { name: "description", content: "Kelola data guru dan mata pelajaran yang diampu." },
      { property: "og:title", content: "Data Guru — SIAKAD" },
      { property: "og:description", content: "Kelola data guru dan mata pelajaran yang diampu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const GENDER: Option[] = [{ value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }];

function Page() {
  const subjects = useOptions("subjects", (r) => String(r["name"]), "name");
  const accounts = useOptions("profiles", (r) => `${String(r["full_name"] || "Pengguna")} · ${String(r["email"] || "")}`, "full_name");
  const opts = subjects.data ?? [];
  return (
    <AdminOnly>
      <CrudPage
        table="teachers" title="Data Guru" singular="Guru" description="Daftar guru dan mata pelajaran yang diampu."
        icon={<UserSquare2 className="size-5" />} orderBy="full_name"
        searchKeys={["full_name", "nip", "phone"]}
        filters={[{ name: "gender", label: "Jenis Kelamin", options: GENDER }]}
        columns={[
          { key: "nip", label: "NIP", className: "hidden md:table-cell" },
          { key: "full_name", label: "Nama", render: (r) => <span className="font-medium">{String(r["full_name"])}</span> },
          { key: "subject_ids", label: "Mata Pelajaran", render: (r) => (
            <div className="flex flex-wrap gap-1">
              {(Array.isArray(r["subject_ids"]) ? r["subject_ids"] : []).map((id) => (
                <Badge key={String(id)} className="bg-accent text-accent-foreground hover:bg-accent">{opts.find((o) => o.value === id)?.label ?? "-"}</Badge>
              ))}
            </div>
          ) },
          { key: "phone", label: "Kontak", className: "hidden lg:table-cell" },
        ]}
        fields={[
          { name: "nip", label: "NIP" },
          { name: "full_name", label: "Nama Lengkap", required: true },
          { name: "gender", label: "Jenis Kelamin", type: "select", options: GENDER, required: true },
          { name: "phone", label: "Kontak" },
          { name: "subject_ids", label: "Mata Pelajaran", type: "multiselect", options: opts },
          { name: "user_id", label: "Akun pengguna", type: "select", options: accounts.data ?? [] },
        ]}
      />
    </AdminOnly>
  );
}
