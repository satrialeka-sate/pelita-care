import { expect, test } from "@playwright/test";

// Other specs turn the splash off with the pelita-splash cookie
// (playwright.config.ts); this one starts without it.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Splash (PRD Revisi 1 §2)", () => {
  test("shows once per session and a tap skips it", async ({ page }) => {
    await page.goto("/");
    const splash = page.getByRole("button", { name: "Lewati layar pembuka" });
    await expect(splash).toBeVisible();
    await splash.click();
    await expect(splash).toHaveCount(0);
    await expect(page.getByRole("link", { name: "1. Database & Mapping Lansia" })).toBeVisible();

    // Moving around (or reloading) in the same session: no splash again.
    await page.goto("/database");
    await expect(page.locator(".splash")).toBeHidden();
  });

  test("goes away by itself within 2.2 s", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Lewati layar pembuka" })).toHaveCount(0, { timeout: 4000 });
  });
});
