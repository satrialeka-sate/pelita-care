import { expect, test } from "@playwright/test";

// Local seeded Supabase: lansia #1 Siti Aminah (P1, NIK 9999010101450001,
// contact 1 080022220001 verified, contact 2 080022220002 not verified).
const SITI = "/database/lansia/b0000000-0000-4000-8000-000000000001";
const AHMAD = "/database/lansia/b0000000-0000-4000-8000-000000000002";

test.describe("Detail Lansia (PRD 5.4)", () => {
  test("shows the profile card, actions and priority card", async ({ page }) => {
    await page.goto(SITI);
    await expect(page.getByRole("heading", { level: 1, name: "Detail Lansia" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Siti Aminah" })).toBeVisible();
    await expect(page.getByText("PC-RW03-0001 · didata")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Telepon kontak darurat/ })).toHaveAttribute("href", "tel:080022220001");
    await expect(page.getByRole("link", { name: /^Jadwalkan kunjungan untuk/ })).toHaveAttribute(
      "href",
      "/kunjungan/baru?lansia=b0000000-0000-4000-8000-000000000001",
    );
    const prioritas = page.getByRole("region", { name: "Prioritas Pelayanan" });
    await expect(prioritas).toContainText("Tinggal sendiri, terbaring, kondisi berat");
    await expect(prioritas).toContainText("Rina Kartika");
  });

  // #118: KTP-style photo box (150 × 120) left of the name, at 390 and 360 px.
  for (const width of [390, 360]) {
    test(`the profile photo sits left of the name at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(SITI);
      // boundingBox() does not wait; the photo streams in after the name.
      const fotoBox = page.getByTestId("hero-foto");
      const namaBox = page.getByRole("heading", { level: 2, name: "Siti Aminah" });
      await expect(fotoBox).toBeVisible();
      await expect(namaBox).toBeVisible();
      const foto = (await fotoBox.boundingBox())!;
      const nama = (await namaBox.boundingBox())!;
      expect(foto.width).toBe(150);
      expect(foto.height).toBe(120);
      expect(foto.x + foto.width).toBeLessThan(nama.x);
      expect(nama.y).toBeGreaterThanOrEqual(foto.y);
      expect(nama.y).toBeLessThan(foto.y + foto.height);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll).toBeLessThanOrEqual(width);
    });
  }

  // Revisi 1 §4: equal width, one-line labels, at 390 and 360 px.
  for (const width of [390, 360]) {
    test(`Telepon and Kunjungi sit side by side at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(SITI);
      const teleponLink = page.getByRole("link", { name: /^Telepon kontak darurat/ });
      const kunjungiLink = page.getByRole("link", { name: /^Jadwalkan kunjungan untuk/ });
      await expect(teleponLink).toBeVisible();
      await expect(kunjungiLink).toBeVisible();
      const telepon = await teleponLink.boundingBox();
      const kunjungi = await kunjungiLink.boundingBox();
      expect(telepon!.y).toBe(kunjungi!.y);
      expect(telepon!.width).toBe(kunjungi!.width);
      for (const box of [telepon!, kunjungi!]) expect(box.height).toBe(56);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll).toBeLessThanOrEqual(width);
    });
  }

  test("shows the eight groups in PRD order", async ({ page }) => {
    await page.goto(SITI);
    // allTextContents() does not wait for streamed content
    await expect(page.getByRole("heading", { level: 2, name: "Foto", exact: true })).toBeVisible();
    const headings = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();
    expect(headings.slice(1)).toEqual([
      "Prioritas Pelayanan",
      "Identitas & Status",
      "Alamat & Tempat Tinggal",
      "Kontak Darurat",
      "Kesehatan",
      "Kebutuhan",
      "Ekonomi & Bantuan",
      "Catatan Terbatas",
      "Foto",
    ]);
  });

  // PRD 8.11 / UU PDP: masked on the server, so the full NIK and the second
  // phone number are nowhere in the HTML sent to the browser.
  test("never sends the full NIK or the uncalled phone number to the browser", async ({ page }) => {
    const res = await page.goto(SITI);
    await expect(page.getByText("9999 •••• •••• 0001")).toBeVisible();
    await expect(page.getByText("0800 •••• 0002")).toBeVisible();
    const html = (await res!.text()) + (await page.content());
    expect(html).not.toContain("9999010101450001");
    expect(html).not.toContain("080022220002");
  });

  test("lists needs and economy with the right labels", async ({ page }) => {
    await page.goto(SITI);
    const kebutuhan = page.getByRole("region", { name: "Kebutuhan" });
    await expect(kebutuhan).toContainText("Makan siang setiap hari");
    const ekonomi = page.getByRole("region", { name: "Ekonomi & Bantuan" });
    await expect(ekonomi).toContainText("< Rp1 juta");
    await expect(page.getByTestId("hero-foto")).toContainText("Belum ada izin foto");
  });

  test("non-P1 priority card is not pink", async ({ page }) => {
    await page.goto(AHMAD);
    await expect(page.getByRole("region", { name: "Prioritas Pelayanan" })).not.toHaveClass(/bg-p1-bg/);
  });

  test("Perbarui Data links to the edit form and back goes to the list", async ({ page }) => {
    await page.goto(SITI);
    await expect(page.getByRole("link", { name: "Perbarui Data" })).toHaveAttribute(
      "href",
      "/database/lansia/b0000000-0000-4000-8000-000000000001/ubah",
    );
    await page.getByRole("link", { name: "Kembali" }).click();
    await expect(page).toHaveURL("/database/lansia");
  });

  for (const [label, path] of [
    ["unknown id", "/database/lansia/b0000000-0000-4000-8000-000000000099"],
    ["malformed id", "/database/lansia/bukan-id"],
  ]) {
    // notFound() runs inside Suspense after streaming has started, so Next.js
    // cannot change the already-sent 200 status. The app is behind Basic
    // Auth and noindex, so the page content is what matters.
    test(`${label} shows a friendly not-found page`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText("Data lansia tidak ditemukan")).toBeVisible();
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
      await expect(page.getByRole("region", { name: "Prioritas Pelayanan" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Kembali ke daftar" })).toHaveAttribute("href", "/database/lansia");
    });
  }

  test("Lansia tab stays active and nothing overflows at 390px", async ({ page }) => {
    await page.goto(SITI);
    await expect(
      page.getByRole("navigation", { name: "Navigasi utama" }).locator('[aria-current="page"]'),
    ).toHaveText("Lansia");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
