"use server";

import { cariLansia, simpanJadwal, type SimpanJadwalResult } from "@/lib/data/kunjungan";
import { todayJakarta } from "@/lib/format";
import { getDb } from "@/lib/supabase/server";

// Arguments come from the browser and are untrusted: the data layer
// validates them before touching the database.

/** Saves a new visit schedule (PRD 6.2). */
export async function simpanJadwalAction(draft: unknown): Promise<SimpanJadwalResult> {
  return simpanJadwal(getDb(), draft, todayJakarta());
}

/** Lansia search in the schedule form. */
export async function cariLansiaAction(text: string) {
  return cariLansia(getDb(), String(text));
}
