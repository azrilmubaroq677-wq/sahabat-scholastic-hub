import { useQuery } from "@tanstack/react-query";
import { table } from "@/lib/db";
import type { Option } from "@/components/crud-page";

export function useOptions(name: string, label: (r: Record<string, unknown>) => string, order: string) {
  return useQuery({
    queryKey: ["crud", name],
    queryFn: async () => {
      const { data, error } = await table(name).select("*").order(order, { ascending: true });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    select: (rows): Option[] => rows.map((r) => ({ value: String(r["id"]), label: label(r) })),
  });
}
