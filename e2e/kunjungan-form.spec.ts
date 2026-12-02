import { expect, test } from "@playwright/test";

// Writes to the local seeded Supabase stack (project mobile-chromium-writes).
// Every schedule made here has a note starting with "E2E" and is deleted afterwards.

const SITI = "b0000000-0000-4000-8000-000000000001";

async function deleteE2eRows() {
  const url = process.env.E2E_SUPABASE_URL;
  const key = process.env.E2E_SUPABASE_SECRET_KEY;
  if (!url?.startsWith("http://127.0.0.1") || !key) throw new Error("E2E must run against the local Supabase stack");
  const res = await fetch(`${url}/rest/v1/kunjungan?catatan_relawan=like.E2E*`, {
    method: "DELETE",
    headers: { apikey: key },
  });
  expect(res.ok).toBe(true);
}

test.beforeAll(deleteE2eRows);
test.afterAll(deleteE2eRows);

test.describe("Input Jadwal Kunjungan (PRD 6.2)", () => {
  test("from a lansia profile: prefilled lansia and PIC, saved to that date", async ({ page }) => {
    await page.goto(`/database/lansia/${SITI}`);
    await page.getByRole("link", { name: /jadwalkan kunjungan/i }).click();
    await expect(page).toHaveURL(`/kunjungan/baru?lansia=${SITI}`);

    const card = page.getByTestId("lansia-terpilih");
    await expect(card).toContainText("Siti Aminah");
    await expect(card).toContainText("PC-RW03-0001 · RT 01");
    await expect(page.getByText("Patokan: Depan warung biru")).toBeVisible();
    await expect(page.getByLabel("Relawan 1 *").locator("option:checked")).toHaveText("Rina Kartika");

    const tanggal = await page.getByLabel("Tanggal *").inputValue();
    await page.getByLabel("Jam *").selectOption("09:00");
    await page.getByRole("checkbox", { name: "Berkunjung & ngobrol" }).check();
    await page.getByLabel("Relawan 2").selectOption({ label: "Budi Santoso" });
    await page.getByLabel("Catatan untuk relawan").fill("E2E bawa tensimeter");
    await page.getByRole("button", { name: "Simpan Jadwal" }).click();

    await expect(page).toHaveURL(`/kunjungan/jadwal?tanggal=${tanggal}`);
  });

  test("searches a lansia and checks required fields first", async ({ page }) => {
    await page.goto("/kunjungan/baru");
    await page.getByRole("button", { name: "Simpan Jadwal" }).click();
    await expect(page.getByText("Pilih lansia yang dikunjungi")).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Cari lansia" })).toBeFocused();

    await page.getByRole("searchbox", { name: "Cari lansia" }).fill("siti");
    await page.getByRole("button", { name: /Siti Aminah/ }).click();
    await expect(page.getByTestId("lansia-terpilih")).toContainText("Siti Aminah");
    await expect(page.getByLabel("Relawan 1 *").locator("option:checked")).toHaveText("Rina Kartika");
  });
});
