import "server-only";
import type { Db } from "@/lib/supabase/server";
import { failIf } from "./errors";

export type RelawanOption = { id: string; nama: string };

/** Active volunteers for the PIC select (PRD 7 no. 44), A-Z. */
export async function getActiveRelawan(db: Db): Promise<RelawanOption[]> {
  const { data, error } = await db
    .from("relawan")
    .select("id, nama")
    .eq("aktif", true)
    .order("nama", { ascending: true });
  failIf(error, "Data relawan tidak dapat dimuat.");
  return data ?? [];
}
