import { describe, expect, it } from "vitest";
import { monthRange, tally } from "@/lib/attendance";

describe("rekap kehadiran", () => {
  it("menghitung persentase hadir dari seluruh hari tercatat", () => {
    const t = tally(["hadir", "hadir", "hadir", "sakit"]);
    expect(t).toMatchObject({ hadir: 3, sakit: 1, total: 4, pct: 75 });
  });
  it("0% bila belum ada data", () => {
    expect(tally([]).pct).toBe(0);
  });
  it("rentang bulan Februari tahun kabisat", () => {
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});
