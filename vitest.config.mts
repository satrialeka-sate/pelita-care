import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    // The long form tests type a lot; under full coverage on a busy machine
    // they can pass 5 s. Logic is unchanged, only the patience.
    testTimeout: 15_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      // Unit-tested code. Route files under src/app (pages/layouts, mostly
      // async Server Components that Vitest cannot render) are covered by
      // Playwright E2E tests instead — see Next.js testing docs.
      include: ["src/lib/**", "src/components/**", "src/proxy.ts"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/lib/database.types.ts"],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
