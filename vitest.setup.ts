import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

// `server-only` throws outside React Server Components; tests run in plain
// Node/jsdom, so replace it with the empty module Next.js uses on the server.
vi.mock("server-only", () => ({}));
