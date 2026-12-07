import { expect, test, type Page } from "@playwright/test";

const noHorizontalScroll = async (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** True when the element's text is clipped (ellipsis or overflow). */
const isClipped = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) => els.map((el) => el.scrollWidth > el.clientWidth));

/** A title pill must show its text, not just a yellow box. */
const expectReadablePill = async (page: Page) => {
  const pill = page.getByRole("heading", { level: 1 });
  const fontSize = await pill.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(16);
};

const activeTab = (page: Page) =>
  page.getByRole("navigation", { name: "Navigasi utama" }).locator('[aria-current="page"]');

test.describe("Beranda (PRD 5.1)", () => {
  test("shows Menu Utama with the 7 numbered programs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Menu Utama" })).toBeVisible();
    const rows = page.getByRole("navigation", { name: "Menu Utama" }).getByRole("listitem");
    await expect(rows).toHaveText([
      "1. Database & Mapping Lansia",
      "2. Kunjungan Lansia",
      "3. Healthy Senior Program",
      "4. Berbagi",
      "5. Antar Lansia",
      "6. Keuangan",
      "7. Report",
    ]);
    await expect(activeTab(page)).toHaveText("Beranda");
    expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
    await expectReadablePill(page);
    // Figma 1.1: every title is shown in full at 390px, none ellipsized
    expect(await isClipped(page, '[data-testid="menu-title"]')).not.toContain(true);
  });

  test("has no greeting, notifications or summary cards", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/selamat (pagi|siang|sore|malam)|notifikasi/i)).toHaveCount(0);
  });

  for (const title of ["Healthy Senior Program", "Berbagi", "Antar Lansia", "Keuangan", "Report"]) {
    test(`menu "${title}" opens Under Construction and closes again`, async ({ page }) => {
      await page.goto("/");
      const trigger = page.getByRole("button", { name: new RegExp(title) });
      await trigger.click();
      const dialog = page.getByRole("dialog", { name: /under construction/i });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText("Menu ini sedang dibuat.");
      await dialog.getByRole("button", { name: "Tutup" }).click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }

  test("Escape closes the modal (keyboard user)", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Report/ }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test.describe("Module menus (PRD 5.2, 6.1)", () => {
  test("Beranda → Database & Mapping → back to Beranda", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "1. Database & Mapping Lansia" }).click();
    await expect(page).toHaveURL("/database");
    await expect(
      page.getByRole("heading", { level: 1, name: "Database & Mapping Lansia" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^\d\. / })).toHaveText([
      "1. Profil Lansia",
      "2. Input & Update Data Lansia",
      "3. Infografik Data Lansia",
      "4. Panduan Database",
    ]);
    await expect(activeTab(page)).toHaveText("Lansia");
    expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
    await expectReadablePill(page);

    await page.getByRole("link", { name: "Kembali" }).click();
    await expect(page).toHaveURL("/");
  });

  test("Beranda → Kunjungan Lansia; Infografik Kunjungan opens its page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "2. Kunjungan Lansia" }).click();
    await expect(page).toHaveURL("/kunjungan");
    await expect(page.getByRole("heading", { level: 1, name: "Kunjungan Lansia" })).toBeVisible();
    await expect(activeTab(page)).toHaveText("Kunjungan");
    expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
    await expectReadablePill(page);

    await page.getByRole("link", { name: "3. Infografik Kunjungan" }).click();
    await expect(page).toHaveURL("/kunjungan/infografik");
    await expect(page.getByRole("heading", { level: 1, name: "Infografik Kunjungan" })).toBeVisible();
  });

  test("the Kunjungan tab opens the Kunjungan menu", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Navigasi utama" })
      .getByRole("link", { name: "Kunjungan" })
      .click();
    await expect(page).toHaveURL("/kunjungan");
  });

  test("title pills stay on one line at 320px (corner: smallest phones)", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ["/", "/database", "/kunjungan"]) {
      await page.goto(path);
      const box = await page.getByRole("heading", { level: 1 }).boundingBox();
      expect(box!.height).toBeLessThan(56); // one line + padding
      expect(box!.width).toBeGreaterThan(120); // not collapsed to an empty pill
      expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("Panduan Database (PRD 5.8)", () => {
  test("the Panduan tab opens the guide with the tab lit and no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Panduan" }).click();
    await expect(page).toHaveURL("/database/panduan");
    await expect(page.getByRole("heading", { level: 1, name: "Panduan Database" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(11);
    await expect(
      page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Panduan" }),
    ).toHaveAttribute("aria-current", "page");
    expect(await noHorizontalScroll(page)).toBeLessThanOrEqual(0);
  });
});
