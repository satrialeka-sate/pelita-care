// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config, proxy } from "./proxy";

const request = (authorization?: string) =>
  new NextRequest("https://pelita.test/database", {
    headers: authorization ? { authorization } : {},
  });

const basic = (raw: string) => `Basic ${Buffer.from(raw).toString("base64")}`;

describe("proxy (Basic Auth gate)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("lets the request through with correct credentials", () => {
    vi.stubEnv("APP_ACCESS_USER", "pelita");
    vi.stubEnv("APP_ACCESS_PASSWORD", "rahasia");

    const res = proxy(request(basic("pelita:rahasia")));

    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("asks for credentials with 401 when none are sent", async () => {
    vi.stubEnv("APP_ACCESS_USER", "pelita");
    vi.stubEnv("APP_ACCESS_PASSWORD", "rahasia");

    const res = proxy(request());

    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe(
      'Basic realm="Pelita Care", charset="UTF-8"',
    );
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.text()).toBe("Perlu kata sandi.");
  });

  it("rejects wrong credentials with 401", () => {
    vi.stubEnv("APP_ACCESS_USER", "pelita");
    vi.stubEnv("APP_ACCESS_PASSWORD", "rahasia");

    expect(proxy(request(basic("pelita:tebakan"))).status).toBe(401);
  });

  it("fails closed when the password env var is missing", () => {
    vi.stubEnv("APP_ACCESS_USER", "pelita");
    vi.stubEnv("APP_ACCESS_PASSWORD", undefined);

    expect(proxy(request(basic("pelita:"))).status).toBe(401);
  });

  it("guards every page but skips non-sensitive static assets", () => {
    // public/brand (logos) and public/fonts must load without auth because
    // the next/image optimizer fetches them server-side without credentials.
    // The web manifest is fetched by the browser without credentials (PWA
    // install); it only holds the app name, colours and icon paths.
    expect(config.matcher).toEqual([
      "/((?!_next/static|_next/image|brand/|fonts/|favicon.ico|manifest.webmanifest).*)",
    ]);
  });
});
