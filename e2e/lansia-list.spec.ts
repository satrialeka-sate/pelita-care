import { expect, test, type Page } from "@playwright/test";

// Runs against the local Supabase stack with supabase/seed.sql (8 fictitious
// lansia, 7 aktif: P1 Kartini, P1 Siti, P2 Ahmad, P3 Hendra, P3 Sumarni,
// P4 Joko, P4 Ratna; Yusuf is 'pindah').

const names = (page: Page) => page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();

test.describe("Profil Lansia list (PRD 5.3)", () => {
  test("shows active lansia sorted P1->P4 then A-Z, with the count row", async ({ page }) => {
    await page.goto("/database/lansia");
    await expect(page.getByRole("heading", { level: 1, name: "Profil Lansia" })).toBeVisible();
    expect(await names(page)).toEqual([
      "Kartini Wulandari",
      "Siti Aminah",
      "Ahmad Suryadi",
      "Hendra Gunawan",
      "Sumarni",
      "Joko Prasetyo",
      "Ratna Sari",
    ]);
    await expect(page.getByText("7 lansia · urut prioritas")).toBeVisible();
    await expect(page.getByText("Yusuf Hidayat")).toHaveCount(0); // status pindah
  });

  test("priority chips show active counts and filter the list", async ({ page }) => {
    await page.goto("/database/lansia");
    await page.getByRole("link", { name: "P1 (2)" }).click();
    await expect(page).toHaveURL("/database/lansia?p=P1");
    expect(await names(page)).toEqual(["Kartini Wulandari", "Siti Aminah"]);
    await expect(page.getByRole("link", { name: "P2 (1)" })).toBeVisible();
  });

  test("search by name works without JavaScript too (GET form)", async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      httpCredentials: { username: "e2e", password: "e2e-only-password" },
    });
    const page = await context.newPage();
    await page.goto("http://localhost:3210/database/lansia");
    await page.getByRole("searchbox", { name: "Cari lansia" }).fill("siti");
    await page.getByRole("button", { name: "Cari" }).click();
    await expect(page).toHaveURL(/cari=siti/);
    expect(await names(page)).toEqual(["Siti Aminah"]);
    await context.close();
  });

  test("search by RT and by kode", async ({ page }) => {
    await page.goto("/database/lansia?cari=RT%205");
    expect(await names(page)).toEqual(["Sumarni"]);
    await page.goto("/database/lansia?cari=PC-RW03-0006");
    expect(await names(page)).toEqual(["Joko Prasetyo"]);
  });

  test("RT select filters and keeps the priority filter", async ({ page }) => {
    await page.goto("/database/lansia?p=P1");
    await page.getByLabel("Filter RT").selectOption("03");
    await expect(page).toHaveURL("/database/lansia?p=P1&rt=03");
    expect(await names(page)).toEqual(["Kartini Wulandari"]);
  });

  test("a filter with no match shows the filtered empty state", async ({ page }) => {
    await page.goto("/database/lansia?p=P2&rt=08");
    await expect(page.getByText("Tidak ada lansia yang cocok")).toBeVisible();
    await page.getByRole("link", { name: "Hapus filter" }).click();
    await expect(page).toHaveURL("/database/lansia");
  });

  // [OWASP A03] filter syntax in the search box must not change the query
  test("filter-injection attempts return nothing instead of other rows", async ({ page }) => {
    await page.goto(`/database/lansia?cari=${encodeURIComponent("x,status.eq.pindah")}`);
    await expect(page.getByText("Tidak ada lansia yang cocok")).toBeVisible();
    await expect(page.getByText("Yusuf Hidayat")).toHaveCount(0);
  });

  test("unknown URL params are ignored, not errors", async ({ page }) => {
    const res = await page.goto("/database/lansia?p=P9&rt=99");
    expect(res?.status()).toBe(200);
    expect(await names(page)).toHaveLength(7);
  });

  test("card opens the detail URL; Tambah Lansia goes to the form", async ({ page }) => {
    await page.goto("/database/lansia");
    await expect(page.getByRole("link", { name: /Tambah Lansia/ })).toHaveAttribute("href", "/database/lansia/baru");
    await page.getByRole("link", { name: /Siti Aminah/ }).click();
    await expect(page).toHaveURL(/\/database\/lansia\/b0000000-0000-4000-8000-000000000001$/);
  });

  test("Lansia tab is active and nothing overflows at 390px", async ({ page }) => {
    await page.goto("/database/lansia");
    await expect(
      page.getByRole("navigation", { name: "Navigasi utama" }).locator('[aria-current="page"]'),
    ).toHaveText("Lansia");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
