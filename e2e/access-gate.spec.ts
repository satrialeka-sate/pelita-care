import { expect, test } from "@playwright/test";

const PAGES = ["/", "/database", "/database/lansia", "/kunjungan"];

test.describe("Basic Auth access gate", () => {
  for (const path of PAGES) {
    // Plain fetch: Playwright request contexts inherit httpCredentials from config.
    test(`blocks ${path} without credentials`, async ({ baseURL }) => {
      const res = await fetch(`${baseURL}${path}`);
      expect(res.status).toBe(401);
      expect(res.headers.get("www-authenticate")).toContain("Basic");
    });
  }

  test("blocks wrong credentials", async ({ baseURL }) => {
    const res = await fetch(`${baseURL}/`, {
      headers: { authorization: `Basic ${Buffer.from("e2e:salah").toString("base64")}` },
    });
    expect(res.status).toBe(401);
  });

  test("opens the app with correct credentials and sends security headers", async ({
    page,
  }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    expect(res?.headers()["x-frame-options"]).toBe("DENY");
    expect(res?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(res?.headers()["referrer-policy"]).toBe("same-origin");
    expect(res?.headers()["x-powered-by"]).toBeUndefined();
  });

  test("has no horizontal scroll at 390px", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("never ships Supabase keys to the browser bundle", async ({ page }) => {
    const bodies: string[] = [];
    page.on("response", async (r) => {
      if (r.url().includes("/_next/static/") && r.url().endsWith(".js")) {
        bodies.push(await r.text());
      }
    });
    await page.goto("/", { waitUntil: "networkidle" });
    for (const body of bodies) {
      expect(body).not.toMatch(/SUPABASE_SECRET_KEY|service_role|sb_secret_/);
    }
  });
});
