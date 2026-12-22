import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, rpc, getUser } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), getUser: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from, rpc, auth: { getUser } } }));
import { scheduleOptions } from "@/lib/schedule-data";

describe("protected timetable teacher directory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: { id: "my-account" } }, error: null });
    from.mockImplementation((table: string) => {
      const data = table === "teachers"
        ? [{ id: "own-teacher", full_name: "Guru Saya", subject_ids: ["math"], user_id: "my-account" }]
        : [];
      const query = { select: vi.fn(), order: vi.fn(), eq: vi.fn(), range: vi.fn(), then: vi.fn() };
      for (const method of [query.select, query.order, query.eq, query.range]) method.mockReturnValue(query);
      query.then.mockImplementation((resolve: (value: unknown) => unknown) => Promise.resolve({ data, error: null }).then(resolve));
      return query;
    });
  });

  it("keeps authorized names without treating directory entries as private teacher records", async () => {
    rpc.mockResolvedValue({ data: [{ id: "own-teacher", full_name: "Guru Saya" }, { id: "other-teacher", full_name: "Guru Jadwal" }], error: null });
    const result = await scheduleOptions.queryFn!({} as never);
    expect(rpc).toHaveBeenCalledWith("schedule_teacher_names");
    expect(result.teachers).toEqual([
      { id: "own-teacher", full_name: "Guru Saya", subject_ids: ["math"], user_id: "my-account" },
      { id: "other-teacher", full_name: "Guru Jadwal", subject_ids: [], user_id: null },
    ]);
    expect(result.ownTeachers).toEqual(["own-teacher"]);
  });

  it("does not fall back to private records when the directory request fails", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "Directory unavailable" } });
    await expect(scheduleOptions.queryFn!({} as never)).rejects.toThrow("Directory unavailable");
  });
});