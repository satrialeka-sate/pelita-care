// @vitest-environment node
import { describe, expect, it } from "vitest";
import { securityHeaders, headersConfig } from "./security-headers";

const value = (key: string) =>
  securityHeaders.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;

describe("securityHeaders", () => {
  it("forbids framing (clickjacking)", () => {
    expect(value("X-Frame-Options")).toBe("DENY");
  });

  it("limits referrer leakage to same origin", () => {
    expect(value("Referrer-Policy")).toBe("same-origin");
  });

  it("disables MIME sniffing", () => {
    expect(value("X-Content-Type-Options")).toBe("nosniff");
  });

  it("does not contain duplicate header keys", () => {
    const keys = securityHeaders.map((h) => h.key.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("headersConfig", () => {
  it("applies the headers to every route", async () => {
    await expect(headersConfig()).resolves.toEqual([
      { source: "/:path*", headers: securityHeaders },
    ]);
  });
});
