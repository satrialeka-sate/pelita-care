import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// findBy* waits 1 s by default; give slow full-coverage runs some slack.
configure({ asyncUtilTimeout: 3000 });

afterEach(() => {
  cleanup();
});

// `server-only` throws outside React Server Components; tests run in plain
// Node/jsdom, so replace it with the empty module Next.js uses on the server.
vi.mock("server-only", () => ({}));
