import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export type Db = SupabaseClient<Database>;

type Env = Record<string, string | undefined>;

/**
 * Reads the server credentials (PRD 9). Error messages never include the
 * key, and a publishable key is refused: it must never be used, or end up,
 * anywhere the browser can see. [OWASP A05:2021]
 */
export function readSupabaseEnv(env: Env = process.env) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Konfigurasi database belum lengkap.");
  if (key.startsWith("sb_publishable_")) {
    throw new Error("Kunci database harus kunci rahasia server.");
  }
  return { url, key };
}

let client: Db | undefined;

/**
 * The only place a Supabase client is created. `server-only` makes the
 * build fail if a Client Component imports this module.
 */
export function getDb(): Db {
  if (!client) {
    const { url, key } = readSupabaseEnv();
    client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}
