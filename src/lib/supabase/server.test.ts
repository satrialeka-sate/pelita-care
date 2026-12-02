// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const createClient = vi.hoisted(() => vi.fn(() => ({ tag: "client" })));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

const load = async () => {
  vi.resetModules();
  return import("./server");
};

describe("readSupabaseEnv", () => {
  it("returns url and secret key", async () => {
    const { readSupabaseEnv } = await load();
    expect(
      readSupabaseEnv({ SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x" }),
    ).toEqual({ url: "https://abc.supabase.co", key: "sb_secret_x" });
  });

  it.each([
    ["url missing", { SUPABASE_SECRET_KEY: "sb_secret_x" }],
    ["key missing", { SUPABASE_URL: "https://abc.supabase.co" }],
    ["empty values", { SUPABASE_URL: "", SUPABASE_SECRET_KEY: "" }],
  ])("fails with a generic message when %s", async (_, env) => {
    const { readSupabaseEnv } = await load();
    expect(() => readSupabaseEnv(env)).toThrow("Konfigurasi database belum lengkap.");
  });

  // corner case: the public key would make every query hit RLS deny-all
  // silently; worse, it signals someone may ship it to the browser.
  it("refuses a publishable (public) key [OWASP A05]", async () => {
    const { readSupabaseEnv } = await load();
    expect(() =>
      readSupabaseEnv({ SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SECRET_KEY: "sb_publishable_x" }),
    ).toThrow("Kunci database harus kunci rahasia server.");
  });

  it("never puts the key value in the error message", async () => {
    const { readSupabaseEnv } = await load();
    try {
      readSupabaseEnv({ SUPABASE_URL: "", SUPABASE_SECRET_KEY: "sb_secret_TOPSECRET" });
    } catch (e) {
      expect(String(e)).not.toContain("TOPSECRET");
    }
    expect.assertions(1);
  });
});

describe("getDb", () => {
  beforeEach(() => {
    createClient.mockClear();
    vi.stubEnv("SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_x");
  });

  it("creates one stateless server client and reuses it", async () => {
    const { getDb } = await load();
    const first = getDb();
    const second = getDb();
    expect(first).toBe(second);
    expect(createClient).toHaveBeenCalledOnce();
    expect(createClient).toHaveBeenCalledWith("https://abc.supabase.co", "sb_secret_x", {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  });
});
