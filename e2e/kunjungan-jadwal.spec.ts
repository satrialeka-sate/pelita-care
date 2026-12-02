import { expect, test } from "@playwright/test";

// Read-only. Seed (supabase/seed.sql) relative to the day it was loaded:
// no visit today, one overdue (-3), two upcoming (+2 Siti 09.00, +5),
// two finished, one cancelled.

const jakarta = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const day = (offset: number) => jakarta.format(new Date(Date.now() + offset * 86_400_000));
// The seed used Postgres current_date (UTC), which is a day behind Jakarta after 17:00 UTC.
const seedDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

test.describe("Jadwal Kunjungan (PRD 6.3)", () => {
  test("opens on today with counts, an empty day and the Kunjungan tab lit", async ({ page }) => {
    await page.goto("/kunjungan/jadwal");
    await expect(page.getByRole("heading", { level: 1, name: "Jadwal Kunjungan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Hari ini (0)" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: "Terlambat (1)" })).toBeVisible();
    await expect(page.getByText("Tidak ada kunjungan di hari ini.")).toBeVisible();
    await expect(page.getByRole("list", { name: "Pilih hari" }).getByRole("link")).toHaveCount(7);
    await expect(page.getByRole("link", { name: "Kunjungan", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: "Jadwal Baru" })).toHaveAttribute("href", "/kunjungan/baru");
  });

  test("Terlambat, Akan datang and Selesai tabs list the right visits", async ({ page }) => {
    await page.goto("/kunjungan/jadwal");
    await page.getByRole("link", { name: "Terlambat (1)" }).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("article").getByText("TERLAMBAT")).toBeVisible();

    await page.getByRole("link", { name: "Akan datang" }).click();
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByRole("article").first()).toContainText("Siti Aminah");

    await page.getByRole("link", { name: "Selesai" }).click();
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Lihat Laporan" })).toHaveCount(2);
  });

  test("a day with a visit shows its card with Telepon and Isi Laporan", async ({ page }) => {
    await page.goto(`/kunjungan/jadwal?tanggal=${seedDay(2)}`);
    const card = page.getByRole("article");
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("09.00");
    await expect(card).toContainText("Siti Aminah");
    await expect(card).toContainText("BELUM");
    await expect(card.getByRole("link", { name: "Telepon" })).toHaveAttribute("href", /^tel:08\d+$/);
    await expect(card.getByRole("link", { name: "Isi Laporan" })).toHaveAttribute("href", /\/kunjungan\/[0-9a-f-]{36}\/laporan$/);
    await expect(page.getByRole("link", { name: /, ada kunjungan$/ }).first()).toBeVisible();
  });

  test("week arrows move by seven days and nothing overflows at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(`/kunjungan/jadwal?tanggal=${day(0)}`);
    await page.getByRole("link", { name: "Minggu berikutnya" }).click();
    await expect(page).toHaveURL(`/kunjungan/jadwal?tanggal=${day(7)}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
