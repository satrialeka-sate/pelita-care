import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// E2E credentials are throwaway test values used only by the local test server.
const E2E_USER = "e2e";
const E2E_PASSWORD = "e2e-only-password";
const PORT = 3210;

/**
 * E2E always runs against the LOCAL Supabase stack (seeded, fictitious) and
 * never against production: these env vars override .env.local, and any
 * non-localhost URL is refused. Later milestones' E2E writes data.
 */
function localSupabaseEnv(): Record<string, string> {
  if (process.env.E2E_SUPABASE_URL && process.env.E2E_SUPABASE_SECRET_KEY) {
    return { SUPABASE_URL: process.env.E2E_SUPABASE_URL, SUPABASE_SECRET_KEY: process.env.E2E_SUPABASE_SECRET_KEY };
  }
  let status: { API_URL?: string; SECRET_KEY?: string };
  try {
    // Absolute node + project-local CLI: no PATH lookup.
    const cli = join(__dirname, "node_modules", "supabase", "dist", "supabase.js");
    status = JSON.parse(
      execFileSync(process.execPath, [cli, "status", "-o", "json", "--agent", "no"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }),
    );
  } catch {
    throw new Error("E2E butuh Supabase lokal. Jalankan: npx supabase start (Docker harus menyala).");
  }
  if (!status.API_URL || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(status.API_URL) || !status.SECRET_KEY) {
    throw new Error("E2E hanya boleh memakai Supabase lokal (127.0.0.1).");
  }
  // Cache for Playwright worker processes, which re-evaluate this file.
  process.env.E2E_SUPABASE_URL = status.API_URL;
  process.env.E2E_SUPABASE_SECRET_KEY = status.SECRET_KEY;
  return { SUPABASE_URL: status.API_URL, SUPABASE_SECRET_KEY: status.SECRET_KEY };
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Pixel 7"],
    viewport: { width: 390, height: 844 },
    httpCredentials: { username: E2E_USER, password: E2E_PASSWORD },
    // The splash (Revisi 1 §2) would cover every first page; splash.spec turns it back on.
    storageState: {
      cookies: [
        { name: "pelita-splash", value: "mati", domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" },
      ],
      origins: [],
    },
  },
  projects: [
    // Read-only specs assert seed counts, so they must not race with writes.
    { name: "mobile-chromium", testIgnore: /(lansia-form|kunjungan-form|kunjungan-laporan)\.spec\.ts/ },
    { name: "mobile-chromium-writes", testMatch: /(lansia-form|kunjungan-form|kunjungan-laporan)\.spec\.ts/, dependencies: ["mobile-chromium"] },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/brand/logo-pelita.png`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { APP_ACCESS_USER: E2E_USER, APP_ACCESS_PASSWORD: E2E_PASSWORD, ...localSupabaseEnv() },
  },
});
