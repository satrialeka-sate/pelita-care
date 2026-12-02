import { expect, test } from "@playwright/test";

// Seed (supabase/seed.sql): 7 active lansia, P1 ×2, P2 ×1, P3 ×2, P4 ×2.
// Read-only: rows written by the writes project are named 'E2E …' and are
// deleted afterwards, so the RW totals are only checked for the seed shape.

test.describe("Infografik sementara (PRD 5.7)", () => {
  test("Menu Database → Infografik shows 8 RT cards and the RW total", async ({ page }) => {
    await page.goto("/database");
    await page.getByRole("link", { name: /Infografik Data Lansia/ }).click();
    await expect(page).toHaveURL("/database/infografik");
    await expect(page.getByRole("note")).toContainText("Tampilan sementara");
    await expect(page.getByRole("heading", { level: 2, name: "Peta Sebaran RW 03" })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /^RT \d\d/ })).toHaveCount(8);
    const total = page.getByRole("region", { name: "Total RW 03" });
    await expect(total.getByLabel(/^P1: \d+$/)).toBeVisible();
    // Only aggregates: no names from the seed appear on the page.
    await expect(page.getByText("Siti Aminah")).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("tapping an RT card opens the list filtered by that RT", async ({ page }) => {
    await page.goto("/database/infografik");
    await page.getByRole("link", { name: /^RT 05/ }).click();
    await expect(page).toHaveURL("/database/lansia?rt=05");
  });
});
