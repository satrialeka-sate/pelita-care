import "server-only";
import type { SebaranRow } from "@/lib/sebaran";
import type { Db } from "@/lib/supabase/server";
import { failIf } from "./errors";

/** Aggregate counts for the infographic; no personal data is read (PRD 5.7). */
export async function getSebaranRt(db: Db): Promise<SebaranRow[]> {
  const { data, error } = await db.from("v_sebaran_rt").select("rt, prioritas, jumlah");
  failIf(error, "Data sebaran tidak dapat dimuat.");
  return (data ?? []) as SebaranRow[];
}
