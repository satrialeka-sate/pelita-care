import { expect, test } from "@playwright/test";

// Seed (supabase/seed.sql): 7 active lansia, P1 x2, P2 x1, one living alone.
// Read-only: rows written by the writes project run afterwards.

test.describe("Infografik Data Lansia (PRD Revisi 1 §7)", () => {
  test("Menu Database → Infografik shows cards A, B and C from the seed", async ({ page }) => {
    await page.goto("/database");
    await page.getByRole("link", { name: /Infografik Data Lansia/ }).click();
    await expect(page).toHaveURL("/database/infografik");
    await expect(page.getByText(/^Data per \d{1,2} \w{3} \d{4}$/)).toBeVisible();
    const a = page.getByRole("region", { name: "Berapa lansia yang kita layani?" });
    await expect(a.getByRole("link", { name: /Total lansia/ })).toContainText("7");
    await expect(a).toContainText("P1: 2 · P2: 1");
    const b = page.getByRole("region", { name: "Di RT mana lansia kita?" });
    await expect(b.getByRole("link", { name: /^RT \d\d: \d+ lansia$/ })).toHaveCount(10);
    await expect(b.locator("[data-titik]")).toHaveCount(7);
    const c = page.getByRole("region", { name: "Apa yang paling dibutuhkan?" });
    await expect(c.getByRole("listitem").first()).toContainText("Kesehatan/obat3");
    // Only aggregates: no names from the seed appear on the page.
    await expect(page.getByText("Siti Aminah")).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("tapping an RT row opens the list filtered by that RT", async ({ page }) => {
    await page.goto("/database/infografik");
    await page.getByRole("link", { name: /^RT 05:/ }).click();
    await expect(page).toHaveURL("/database/lansia?rt=05");
  });
});
