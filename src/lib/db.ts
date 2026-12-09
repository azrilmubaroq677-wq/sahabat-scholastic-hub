import { supabase } from "@/integrations/supabase/client";

export type Row = Record<string, unknown>;

type Result = Promise<{ data: Row[] | null; error: { message: string } | null }>;
interface LooseQuery extends PromiseLike<{ data: Row[] | null; error: { message: string } | null }> {
  select: (cols?: string) => LooseQuery;
  order: (col: string, opts?: { ascending?: boolean }) => LooseQuery;
  eq: (col: string, v: unknown) => LooseQuery;
}
interface LooseTable {
  select: (cols?: string) => LooseQuery;
  insert: (rows: Row | Row[]) => Result;
  update: (row: Row) => { eq: (col: string, v: unknown) => Result };
  delete: () => { eq: (col: string, v: unknown) => Result };
}

/** Untyped access for the generic CRUD screens; RLS still applies. */
export function table(name: string): LooseTable {
  return (supabase as unknown as { from: (t: string) => LooseTable }).from(name);
}
