import { defineConfig, devices } from "@playwright/test";

// E2E credentials are throwaway test values used only by the local test server.
const E2E_USER = "e2e";
const E2E_PASSWORD = "e2e-only-password";
const PORT = 3210;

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
  },
  projects: [{ name: "mobile-chromium" }],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/brand/logo-pelita.png`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { APP_ACCESS_USER: E2E_USER, APP_ACCESS_PASSWORD: E2E_PASSWORD },
  },
});
