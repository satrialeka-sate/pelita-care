import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import sonarjs from "eslint-plugin-sonarjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // SonarJS rules locally = same family of issues SonarCloud reports in CI.
  sonarjs.configs.recommended,
  {
    // Test fixtures use throwaway credentials on purpose (Basic Auth tests).
    // Rule stays active for all application code.
    files: ["**/*.test.{ts,tsx}", "e2e/**", "playwright.config.ts"],
    rules: { "sonarjs/no-hardcoded-passwords": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/lib/database.types.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
