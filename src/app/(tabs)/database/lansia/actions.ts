"use server";

import { simpanLansia, type SimpanResult } from "@/lib/data/simpan-lansia";
import { todayJakarta } from "@/lib/format";
import { getDb } from "@/lib/supabase/server";

/**
 * Server Action for the 8-step form (PRD 5.5). The draft comes from the
 * browser, so it is treated as untrusted and validated again on the server
 * inside simpanLansia. Add: no id. Edit: the lansia id from the route.
 */
export async function simpanLansiaAction(draft: unknown, id?: string): Promise<SimpanResult> {
  return simpanLansia(getDb(), draft, { id, today: todayJakarta() });
}
