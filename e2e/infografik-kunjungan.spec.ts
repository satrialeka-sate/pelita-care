import { expect, test } from "@playwright/test";

// Seed (supabase/seed.sql): 7 active lansia; Sumarni, Ahmad and Ratna never
// visited, Joko 60 days ago. Read-only.

test.describe("Infografik Kunjungan (PRD Revisi 1 §7.6)", () => {
  test("card D lists never-visited lansia first and opens the right detail", async ({ page }) => {
    await page.goto("/kunjungan/infografik");
    const d = page.getByRole("region", { name: "Siapa yang perlu dikunjungi dulu?" });
    await expect(d.getByRole("listitem").filter({ hasText: /^> 30 hari: \d+$/ })).toBeVisible();
    const rows = d.getByRole("link", { name: /RT/ });
    await expect(rows).toHaveCount(7);
    for (let i = 0; i < 3; i++) await expect(rows.nth(i)).toContainText("Belum pernah");
    await expect(rows.nth(3)).toContainText("Joko Prasetyo");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    await rows.nth(3).click();
    await expect(page).toHaveURL(/\/database\/lansia\/b0000000-/);
    await expect(page.getByRole("heading", { level: 2, name: "Joko Prasetyo" })).toBeVisible();
  });
});
