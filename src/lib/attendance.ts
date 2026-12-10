export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";

export const STATUS_LABEL: Record<AttendanceStatus, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpa: "Alpa",
};
export const STATUSES: AttendanceStatus[] = ["hadir", "izin", "sakit", "alpa"];

export type Tally = Record<AttendanceStatus, number> & { total: number; pct: number };

/** Count statuses; pct = share of "hadir" among all recorded days, rounded. */
export function tally(statuses: string[]): Tally {
  const t = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
  for (const s of statuses) if (s in t) t[s as AttendanceStatus]++;
  const total = t.hadir + t.izin + t.sakit + t.alpa;
  return { ...t, total, pct: total ? Math.round((t.hadir / total) * 100) : 0 };
}

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** First and last date (YYYY-MM-DD) of a month given as "YYYY-MM". */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const year = y ?? 2000;
  const mon = m ?? 1;
  const last = new Date(year, mon, 0).getDate();
  const mm = String(mon).padStart(2, "0");
  return { from: `${year}-${mm}-01`, to: `${year}-${mm}-${String(last).padStart(2, "0")}` };
}
