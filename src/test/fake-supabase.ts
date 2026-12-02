import type { Db } from "@/lib/supabase/server";

/**
 * Test double for the Supabase query builder. Every `from(table)` / `rpc` call takes
 * the next queued result and records the chained calls, so tests can assert
 * which filters a data function applied without a real database.
 */
export type QueryResult = { data?: unknown; error?: { code?: string; message: string } | null; count?: number | null };
export type RecordedQuery = { table: string; calls: Array<[string, ...unknown[]]> };

export function fakeSupabase(...results: QueryResult[]) {
  const queries: RecordedQuery[] = [];
  const queue = [...results];

  const client = {
    /** Recorded as a query on "rpc:<name>" whose first call is ["args", args]. */
    rpc(name: string, args: unknown) {
      const builder = client.from(`rpc:${name}`) as object;
      queries[queries.length - 1].calls.push(["args", args]);
      return builder;
    },
    from(table: string) {
      const query: RecordedQuery = { table, calls: [] };
      queries.push(query);
      const result = { data: null, error: null, count: null, ...queue.shift() };
      const builder: unknown = new Proxy(
        {},
        {
          get(_target, prop) {
            if (prop === "then") {
              return (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
                Promise.resolve(result).then(resolve, reject);
            }
            return (...args: unknown[]) => {
              query.calls.push([String(prop), ...args]);
              return builder;
            };
          },
        },
      );
      return builder;
    },
  };

  /** Calls of the n-th query with a given method name. */
  const callsOf = (n: number, method: string) =>
    queries[n].calls.filter(([m]) => m === method).map(([, ...args]) => args);

  return { db: client as unknown as Db, queries, callsOf };
}
