import { expect, test } from "@playwright/test";
import { RT } from "../src/lib/options";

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
    // #138: the gender pie and the age columns sit beside the total.
    await expect(a.getByRole("img", { name: /^Diagram lingkaran jenis kelamin/ })).toBeVisible();
    await expect(a.locator("[data-kolom]")).toHaveCount(4);
    const b = page.getByRole("region", { name: "Di RT mana lansia kita?" });
    await expect(b.getByRole("link", { name: /^RT \d\d: \d+ orang$/ })).toHaveCount(RT.length);
    await expect(b.getByRole("img", { name: /^Diagram lingkaran lansia per RT/ })).toContainText("7");
    await expect(b.getByRole("img", { name: /^Prioritas per RT/ })).toBeVisible();
    // #133: charts. The priority donut adds up to the 7 active lansia of the seed.
    const donut = page.getByRole("region", { name: "Seberapa mendesak keadaan mereka?" });
    await expect(donut.getByRole("img", { name: /^Diagram lingkaran prioritas/ })).toContainText("7");
    await donut.getByRole("button", { name: /^P1 Sangat Tinggi:/ }).click();
    await expect(donut.getByRole("status")).toContainText(/lansia \(\d+%\)/);
    // #135: "Lihat tabel" flips the card over to its table.
    await donut.getByRole("button", { name: "Lihat tabel" }).click();
    expect(await donut.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
    await expect(donut.getByRole("table", { name: "Prioritas lansia" })).toBeVisible();
    await expect(donut.getByRole("button", { name: "Lihat grafik" })).not.toHaveAttribute("aria-disabled");
    await donut.getByRole("button", { name: "Lihat grafik" }).click();
    await expect(donut.getByRole("img", { name: /^Diagram lingkaran prioritas/ })).toBeVisible();
    const usia = page.getByRole("region", { name: "Berapa usia mereka?" });
    await expect(usia.getByRole("img", { name: /^Kelompok usia per RT/ })).toBeVisible();
    await expect(usia.locator("[data-piramida]")).toHaveCount(4);
    await expect(page.getByRole("region", { name: "Perempuan atau laki-laki?" })).toHaveCount(0);
    const c = page.getByRole("region", { name: "Apa yang paling dibutuhkan?" });
    await expect(c.getByRole("listitem").first()).toContainText("Kesehatan/obat3");
    await c.getByRole("combobox", { name: "Pilih wilayah" }).selectOption("02");
    await c.getByRole("button", { name: "Lihat tabel" }).click();
    await expect(c.getByRole("table", { name: "Kebutuhan lansia RT 02" })).toBeVisible();
    // Only aggregates: no names from the seed appear on the page.
    await expect(page.getByText("Siti Aminah")).toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("card A centres the total and the pie, the gender legend below the pie (#140)", async ({ page }) => {
    await page.goto("/database/infografik");
    const a = page.getByRole("region", { name: "Berapa lansia yang kita layani?" });
    const kotak = async (l: import("@playwright/test").Locator) => (await l.boundingBox())!;
    const tengah = (b: { x: number; width: number }) => b.x + b.width / 2;
    const totalUbin = await kotak(a.getByRole("link", { name: /Total lansia/ }));
    const angka = await kotak(a.getByRole("link", { name: /Total lansia/ }).getByText("7", { exact: true }));
    expect(Math.abs(tengah(angka) - tengah(totalUbin))).toBeLessThanOrEqual(2);
    const pie = await kotak(a.getByRole("img", { name: /^Diagram lingkaran jenis kelamin/ }));
    const legenda = await kotak(a.getByRole("list", { name: "Jenis kelamin" }));
    const pieUbin = await kotak(a.getByRole("img", { name: /^Diagram lingkaran jenis kelamin/ }).locator("xpath=../.."));
    expect(Math.abs(tengah(pie) - tengah(pieUbin))).toBeLessThanOrEqual(2);
    expect(Math.abs(tengah(legenda) - tengah(pieUbin))).toBeLessThanOrEqual(2);
    expect(legenda.y).toBeGreaterThanOrEqual(pie.y + pie.height);
    // The age labels stay on one line each.
    for (const label of await a.locator("[data-label-usia]").all()) {
      expect((await kotak(label)).height).toBeLessThanOrEqual(20);
    }
    await expect(a.locator("[data-label-usia]")).toHaveCount(4);
  });

  test("tapping an RT row opens the list filtered by that RT", async ({ page }) => {
    await page.goto("/database/infografik");
    await page.getByRole("link", { name: /^RT 05:/ }).click();
    await expect(page).toHaveURL("/database/lansia?rt=05");
  });
});
