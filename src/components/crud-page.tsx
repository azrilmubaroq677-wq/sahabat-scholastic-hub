import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, Inbox, Loader2, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { table, type Row } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export type Option = { value: string; label: string };
export type Field = {
  name: string;
  label: string;
  type?: "text" | "date" | "number" | "select" | "multiselect" | "boolean";
  options?: Option[];
  required?: boolean;
  placeholder?: string;
};
export type Column = { key: string; label: string; render?: (row: Row) => ReactNode; className?: string };
export type Filter = { name: string; label: string; options: Option[] };

const NONE = "__none__";
const ALL = "__all__";
const PAGE_SIZE = 10;

function labelOf(f: Field, v: unknown): string {
  if (v === null || v === undefined || v === "") return "";
  if (f.type === "select") return f.options?.find((o) => o.value === v)?.label ?? String(v);
  if (f.type === "multiselect" && Array.isArray(v))
    return v.map((x) => f.options?.find((o) => o.value === x)?.label ?? String(x)).join(", ");
  if (f.type === "boolean") return v ? "Ya" : "Tidak";
  return String(v);
}

function valueOf(f: Field, raw: unknown): unknown {
  const s = raw === null || raw === undefined ? "" : String(raw).trim();
  if (f.type === "boolean") return ["ya", "true", "1", "aktif"].includes(s.toLowerCase());
  if (s === "") return f.type === "multiselect" ? [] : null;
  const find = (t: string) =>
    f.options?.find((o) => o.label.toLowerCase() === t.toLowerCase() || o.value === t)?.value ?? null;
  if (f.type === "select") return find(s);
  if (f.type === "multiselect") return s.split(",").map((x) => find(x.trim())).filter(Boolean);
  if (f.type === "number") return Number(s);
  if (f.type === "date" && typeof raw === "number") {
    const d = XLSX.SSF.parse_date_code(raw);
    return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  return s;
}

export function CrudPage(props: {
  table: string;
  title: string;
  description: string;
  singular: string;
  columns: Column[];
  fields: Field[];
  searchKeys: string[];
  filters?: Filter[];
  orderBy: string;
  icon: ReactNode;
}) {
  const { fields, columns } = props;
  const qc = useQueryClient();
  const key = ["crud", props.table];
  const [q, setQ] = useState("");
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Row | null>(null);
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await table(props.table).select("*").order(props.orderBy, { ascending: true });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (list.data ?? []).filter((r) => {
      for (const [k, v] of Object.entries(filterVals)) if (v && v !== ALL && r[k] !== v) return false;
      if (!term) return true;
      return props.searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(term));
    });
  }, [list.data, q, filterVals, props.searchKeys]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const save = useMutation({
    mutationFn: async (row: Row) => {
      const res = editing?.["id"]
        ? await table(props.table).update(row).eq("id", editing["id"])
        : await table(props.table).insert(row);
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: () => {
      toast.success(`${props.singular} berhasil disimpan`);
      setOpen(false);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error("Gagal menyimpan: " + e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: unknown) => {
      const res = await table(props.table).delete().eq("id", id);
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: () => {
      toast.success(`${props.singular} berhasil dihapus`);
      setToDelete(null);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error("Gagal menghapus: " + e.message),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const row: Row = {};
    for (const f of fields) {
      if (f.type === "multiselect") row[f.name] = fd.getAll(f.name).map(String);
      else if (f.type === "boolean") row[f.name] = fd.get(f.name) === "on";
      else {
        const v = String(fd.get(f.name) ?? "").trim();
        row[f.name] = v === "" || v === NONE ? null : f.type === "number" ? Number(v) : v;
      }
    }
    save.mutate(row);
  }

  function exportExcel(rowsToExport: Row[], name: string) {
    const data = rowsToExport.map((r) => Object.fromEntries(fields.map((f) => [f.label, labelOf(f, r[f.name])])));
    const ws = XLSX.utils.json_to_sheet(data, { header: fields.map((f) => f.label) });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, props.title.slice(0, 30));
    XLSX.writeFile(wb, name);
  }

  async function onImport(file: File) {
    try {
      const wb = XLSX.read(await file.arrayBuffer());
      const first = wb.SheetNames[0];
      const sheet = first ? wb.Sheets[first] : undefined;
      if (!sheet) throw new Error("File kosong");
      const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
      const out = raw
        .map((r) => {
          const row: Row = {};
          for (const f of fields) {
            const k = Object.keys(r).find((h) => h.trim().toLowerCase() === f.label.toLowerCase() || h.trim() === f.name);
            row[f.name] = valueOf(f, k ? r[k] : "");
          }
          return row;
        })
        .filter((r) => fields.filter((f) => f.required).every((f) => r[f.name] !== null && r[f.name] !== ""));
      if (out.length === 0) {
        toast.error("Tidak ada baris yang valid. Gunakan templat agar judul kolom sesuai.");
        return;
      }
      const res = await table(props.table).insert(out);
      if (res.error) throw new Error(res.error.message);
      toast.success(`${out.length} data berhasil diimpor`);
      void qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      toast.error("Impor gagal: " + (e instanceof Error ? e.message : "format tidak dikenali"));
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">{props.icon}</div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{props.title}</h1>
            <p className="text-sm text-muted-foreground">{props.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImport(f); }} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline"><FileSpreadsheet /> Excel</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => fileRef.current?.click()}><Upload /> Impor dari Excel/CSV</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportExcel(filtered, `${props.table}.xlsx`)}><Download /> Ekspor ke Excel</DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportExcel([], `templat-${props.table}.xlsx`)}><FileSpreadsheet /> Unduh templat impor</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Tambah {props.singular}</Button>
        </div>
      </div>

      <Card className="gap-0 p-0">
        <div className="flex flex-col gap-3 border-b p-4 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Cari..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          {props.filters?.map((f) => (
            <Select key={f.name} value={filterVals[f.name] ?? ALL} onValueChange={(v) => { setFilterVals((s) => ({ ...s, [f.name]: v })); setPage(1); }}>
              <SelectTrigger className="md:w-48"><SelectValue placeholder={f.label} /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua {f.label}</SelectItem>
                {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
        </div>

        {list.isLoading ? (
          <div className="flex justify-center p-16"><Loader2 className="size-6 animate-spin text-primary" /></div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center p-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted"><Inbox className="size-7 text-muted-foreground" /></div>
            <h3 className="mt-4 font-semibold">{q || Object.values(filterVals).some((v) => v && v !== ALL) ? "Data tidak ditemukan" : `Belum ada ${props.singular.toLowerCase()}`}</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {q ? "Coba kata kunci lain atau ubah filter." : `Tambahkan ${props.singular.toLowerCase()} satu per satu, atau impor sekaligus dari file Excel.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">No</TableHead>
                  {columns.map((c) => <TableHead key={c.key} className={c.className}>{c.label}</TableHead>)}
                  <TableHead className="w-24 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={String(r["id"])}>
                    <TableCell className="text-muted-foreground">{(cur - 1) * PAGE_SIZE + i + 1}</TableCell>
                    {columns.map((c) => (
                      <TableCell key={c.key} className={c.className}>{c.render ? c.render(r) : String(r[c.key] ?? "-")}</TableCell>
                    ))}
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" aria-label="Ubah" onClick={() => { setEditing(r); setOpen(true); }}><Pencil /></Button>
                      <Button variant="ghost" size="icon" aria-label="Hapus" className="text-destructive" onClick={() => setToDelete(r)}><Trash2 /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="flex items-center justify-between border-t p-4 text-sm text-muted-foreground">
          <span>{filtered.length} data</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Sebelumnya" disabled={cur <= 1} onClick={() => setPage(cur - 1)}><ChevronLeft /></Button>
            <span>Hal. {cur} / {pages}</span>
            <Button variant="outline" size="icon" aria-label="Berikutnya" disabled={cur >= pages} onClick={() => setPage(cur + 1)}><ChevronRight /></Button>
          </div>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Ubah" : "Tambah"} {props.singular}</DialogTitle></DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4" key={String(editing?.["id"] ?? "new")}>
            {fields.map((f) => <FieldInput key={f.name} f={f} value={editing?.[f.name]} />)}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />} Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus {props.singular.toLowerCase()} ini?</AlertDialogTitle>
            <AlertDialogDescription>Data yang dihapus tidak dapat dikembalikan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => toDelete && remove.mutate(toDelete["id"])}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function FieldInput({ f, value }: { f: Field; value: unknown }) {
  const id = `f-${f.name}`;
  const label = <Label htmlFor={id}>{f.label}{f.required && <span className="text-destructive"> *</span>}</Label>;
  if (f.type === "boolean")
    return <div className="flex items-center justify-between rounded-lg border p-3">{label}<Switch id={id} name={f.name} defaultChecked={!!value} /></div>;
  if (f.type === "select")
    return (
      <div className="space-y-2">{label}
        <Select name={f.name} {...(value ? { defaultValue: String(value) } : f.required ? {} : { defaultValue: NONE })} required={!!f.required}>
          <SelectTrigger id={id} className="w-full"><SelectValue placeholder={`Pilih ${f.label.toLowerCase()}`} /></SelectTrigger>
          <SelectContent>
            {!f.required && <SelectItem value={NONE}>— Tidak ada —</SelectItem>}
            {f.options?.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    );
  if (f.type === "multiselect") {
    const sel = Array.isArray(value) ? value.map(String) : [];
    return (
      <div className="space-y-2">{label}
        <div className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-2">
          {f.options?.map((o) => (
            <label key={o.value} className="flex items-center gap-2 text-sm">
              <Checkbox name={f.name} value={o.value} defaultChecked={sel.includes(o.value)} /> {o.label}
            </label>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">{label}
      <Input id={id} name={f.name} type={f.type ?? "text"} required={!!f.required} placeholder={f.placeholder} defaultValue={value === null || value === undefined ? "" : String(value)} />
    </div>
  );
}
