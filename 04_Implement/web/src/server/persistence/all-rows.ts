import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";

/** The database API returns at most this many rows at a time. */
const PAGE = 1000;

/** Every row of a query that is in a fixed order. */
export async function allRows<T>(
  read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await read(rows.length, rows.length + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) return rows;
  }
}
