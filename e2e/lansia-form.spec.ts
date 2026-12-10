import { expect, test, type Page } from "@playwright/test";

// Writes to the local seeded Supabase stack, so playwright.config runs this
// file in its own project after the read-only specs (their counts stay
// stable). Every lansia made here is named "E2E …" and deleted afterwards.

const NAMA = "E2E Lansia Uji";

async function deleteE2eRows() {
  const url = process.env.E2E_SUPABASE_URL;
  const key = process.env.E2E_SUPABASE_SECRET_KEY;
  if (!url?.startsWith("http://127.0.0.1") || !key) throw new Error("E2E must run against the local Supabase stack");
  const res = await fetch(`${url}/rest/v1/lansia?nama_lengkap=like.E2E*`, {
    method: "DELETE",
    headers: { apikey: key },
  });
  expect(res.ok).toBe(true);
}

test.beforeAll(deleteE2eRows);
test.afterAll(deleteE2eRows);

const lanjut = (page: Page) => page.getByRole("button", { name: "Lanjut" }).click();
const stepTitle = (page: Page, title: string) =>
  expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();

/** After Simpan Data: the Data Tersimpan screen, then on to the profile. */
async function openProfile(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: "Data lansia tersimpan" })).toBeVisible();
  await page.getByRole("link", { name: "Lihat Profil Lansia" }).click();
  await expect(page).toHaveURL(/\/database\/lansia\/[0-9a-f-]{36}$/);
}

async function fillRequiredSteps(page: Page) {
  await stepTitle(page, "Identitas & Status");
  await page.getByLabel("Nama Lengkap *").fill(NAMA);
  await page.getByLabel("Nama Panggilan").fill("Mbah Uji");
  await page.getByRole("button", { name: "Perempuan" }).click();
  await page.getByLabel("Tanggal Lahir").fill("1948-03-14");
  await expect(page.getByLabel("Usia")).toHaveValue(/^\d+ tahun$/);
  await page.getByRole("group", { name: "Agama" }).getByRole("button", { name: "Islam" }).click();
  await lanjut(page);

  await stepTitle(page, "Alamat & Tempat Tinggal");
  await page.getByLabel("Alamat Lengkap").fill("Jl. Uji Coba No. 1");
  await page.getByLabel("RT", { exact: true }).selectOption("05");
  await page.getByRole("radio", { name: /Tinggal sendiri/ }).check();
  await lanjut(page);

  await stepTitle(page, "Kontak Darurat");
  const k1 = page.getByRole("group", { name: "Kontak Darurat 1" });
  await k1.getByLabel("Nama Kontak").fill("Kontak Uji");
  await k1.getByLabel("Hubungan dengan Lansia").selectOption("Anak");
  await k1.getByLabel("No. HP").fill("+62 800 1111 0001");
  await lanjut(page);

  await stepTitle(page, "Kesehatan");
  await page.getByRole("radio", { name: /Berat/ }).check();
  await lanjut(page);

  await stepTitle(page, "Kebutuhan");
  await page.getByRole("checkbox", { name: "Kebutuhan pangan" }).check();
  await page.getByLabel("Keterangan").fill("Makan siang");
  await lanjut(page);

  await stepTitle(page, "Ekonomi & Bantuan");
  await lanjut(page);

  await stepTitle(page, "Prioritas & Pendampingan");
  // PRD 8.5: the suggestion (condition severe -> P1) is preselected.
  await expect(page.getByRole("radio", { name: /P1 · Sangat Tinggi/ })).toBeChecked();
  await page.getByLabel("Alasan Prioritas").fill("Kondisi berat dan tinggal sendiri");
  await lanjut(page);

  await stepTitle(page, "Foto & Persetujuan");
}

test.describe.configure({ mode: "serial" });

test.describe("Form tambah / ubah lansia (PRD 5.5)", () => {
  test("opens from the list on step 1 without a step counter or kode", async ({ page }) => {
    await page.goto("/database/lansia");
    await page.getByRole("link", { name: /Tambah Lansia/ }).click();
    await expect(page).toHaveURL("/database/lansia/baru");
    await expect(page.getByRole("heading", { level: 1, name: "Tambah Data Lansia" })).toBeVisible();
    await stepTitle(page, "Identitas & Status");
    await expect(page.getByRole("progressbar", { name: "Progres pengisian" })).toHaveAttribute("aria-valuenow", "1");
    await expect(page.locator("body")).not.toContainText(/Langkah \d dari 8/);
    await expect(page.locator("body")).not.toContainText("PC-RW03");
    await expect(page.getByRole("navigation", { name: "Navigasi utama" })).toHaveCount(0);
  });

  test("checks each step before moving on: only the name is required", async ({ page }) => {
    await page.goto("/database/lansia/baru");
    await lanjut(page);
    await expect(page.getByText("Nama lengkap minimal 2 huruf")).toBeVisible();
    await expect(page.getByText("Pilih jenis kelamin")).toHaveCount(0);
    await stepTitle(page, "Identitas & Status");
  });

  test("keeps the draft after a reload (sessionStorage)", async ({ page }) => {
    await page.goto("/database/lansia/baru");
    await page.getByLabel("Nama Lengkap *").fill("E2E Draf");
    await page.reload();
    await expect(page.getByLabel("Nama Lengkap *")).toHaveValue("E2E Draf");
  });

  // Revisi 1 §5.4-5.5: only the name is needed; the rest can follow later.
  test("saves with only a name, then completes the data later", async ({ page }) => {
    await page.goto("/database/lansia/baru");
    await page.getByLabel("Nama Lengkap *").fill(NAMA);
    await page.getByRole("button", { name: "Simpan Sekarang" }).click();

    const sheet = page.getByRole("dialog", { name: "Data belum lengkap" });
    await expect(sheet).toContainText("Masih ada 10 isian kosong.");
    await sheet.getByRole("button", { name: "Simpan", exact: true }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Data tersimpan, belum lengkap" })).toBeVisible();
    await page.getByRole("link", { name: "Nanti Saja" }).click();
    await expect(page.getByRole("region", { name: "Data belum lengkap · 10 isian kosong" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Persetujuan didata belum dicatat" })).toBeVisible();

    await page.goto("/database/lansia?lengkap=belum");
    const card = page.getByRole("link", { name: new RegExp(NAMA) });
    await expect(card).toContainText("Belum lengkap");
    await expect(card).toContainText("Belum dinilai");
    await expect(card).toContainText("RT –");

    await card.click();
    await page.getByRole("link", { name: "Lengkapi Data" }).click();
    await expect(page).toHaveURL(/\/ubah\?langkah=1$/);
    await fillRequiredSteps(page);
    await page.getByRole("checkbox", { name: "Setuju didata oleh Pelita Care" }).check();
    await page.getByRole("button", { name: "Simpan Data" }).click();

    await openProfile(page);
    await expect(page.getByRole("region", { name: /Data belum lengkap|Persetujuan didata/ })).toHaveCount(0);
    await deleteE2eRows();
  });

  test("adds a lansia in 8 steps; it gets a kode and shows up in the list", async ({ page }) => {
    await page.goto("/database/lansia/baru");
    await fillRequiredSteps(page);

    const ringkasan = page.getByRole("region", { name: "Ringkasan sebelum disimpan" });
    await expect(ringkasan).toContainText(`${NAMA} (Mbah Uji)`);
    await expect(ringkasan).toContainText("05 / 03");

    await page.getByRole("checkbox", { name: "Setuju didata oleh Pelita Care" }).check();
    await page.getByRole("button", { name: "Simpan Data" }).click();

    // PRD 5.6: Data Tersimpan, with the P1 reminder to visit within 1-2 days.
    await expect(page).toHaveURL(/\/database\/lansia\/[0-9a-f-]{36}\/tersimpan$/);
    await expect(page.getByRole("heading", { level: 1, name: "Data lansia tersimpan" })).toBeVisible();
    await expect(page.getByText("Data Mbah Uji sudah masuk.")).toBeVisible();
    await expect(page.getByRole("note")).toContainText("Jadwalkan kunjungan dalam 1–2 hari.");
    await expect(page.getByRole("navigation", { name: "Navigasi utama" })).toHaveCount(0);
    await openProfile(page);
    await expect(page.getByRole("heading", { level: 2, name: NAMA })).toBeVisible();
    await expect(page.getByText(/PC-RW03-\d{4} · didata/)).toBeVisible();
    // Phone typed as +62 is stored as 08xx (rule 8.12) and shown masked.
    await expect(page.getByText("0800 •••• 0001")).toBeVisible();

    await page.goto(`/database/lansia?cari=${encodeURIComponent(NAMA)}`);
    await expect(page.getByRole("main").getByRole("heading", { level: 2, name: NAMA })).toBeVisible();
  });

  test("the saved draft is gone, so a new add starts empty", async ({ page }) => {
    await page.goto("/database/lansia/baru");
    await stepTitle(page, "Identitas & Status");
    await expect(page.getByLabel("Nama Lengkap *")).toHaveValue("");
  });

  test("edits the lansia; the change shows on the detail page", async ({ page }) => {
    await page.goto(`/database/lansia?cari=${encodeURIComponent(NAMA)}`);
    await page.getByRole("link", { name: new RegExp(NAMA) }).click();
    await page.getByRole("link", { name: "Perbarui Data" }).click();
    await expect(page).toHaveURL(/\/ubah$/);
    await expect(page.getByRole("heading", { level: 1, name: "Ubah Data Lansia" })).toBeVisible();
    await expect(page.getByLabel("Nama Lengkap *")).toHaveValue(NAMA);

    await page.getByLabel("Nama Panggilan").fill("Nenek Uji");
    for (let i = 0; i < 7; i++) await lanjut(page);
    await page.getByRole("button", { name: "Simpan Data" }).click();

    await openProfile(page);
    await expect(page.getByText("Panggilan: Nenek Uji")).toBeVisible();
  });

  // PRD 8.10: a photo only with consent; it goes once consent is withdrawn.
  test("uploads a photo with consent and removes it when consent is withdrawn", async ({ page }) => {
    const PNG_1X1 = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    await page.goto(`/database/lansia?cari=${encodeURIComponent(NAMA)}`);
    await page.getByRole("link", { name: new RegExp(NAMA) }).click();
    await expect(page).toHaveURL(/\/database\/lansia\/[0-9a-f-]{36}$/);
    const detailUrl = page.url();
    await page.getByRole("link", { name: "Perbarui Data" }).click();
    await stepTitle(page, "Identitas & Status");

    // Revisi 1 §6.5: the photo is on step 1, behind its own consent box.
    const upload = page.getByLabel("Galeri", { exact: true });
    await expect(upload).toBeDisabled();
    await page.getByRole("checkbox", { name: "Lansia atau wali setuju difoto" }).check();
    await upload.setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG_1X1 });
    await expect(page.getByRole("img", { name: "Pratinjau foto" })).toBeVisible();
    for (let i = 0; i < 7; i++) await lanjut(page);
    await expect(page.getByRole("checkbox", { name: "Setuju difoto" })).toBeChecked();
    await page.getByRole("button", { name: "Simpan Data" }).click();

    // #122: the form photo is the profile photo, not a gallery photo.
    await openProfile(page);
    await expect(page).toHaveURL(detailUrl);
    const hero = page.getByTestId("hero-foto");
    const foto = hero.getByRole("img", { name: `Foto ${NAMA}` });
    await expect(foto).toBeVisible();
    // The private file really loads through its signed URL.
    await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    const galeri = page.getByRole("region", { name: "Foto" });
    await expect(galeri).toContainText("0/9");

    // Revisi 1 §3.1: the list card shows the profile thumbnail, square, instead of initials.
    await page.goto(`/database/lansia?cari=${encodeURIComponent(NAMA)}`);
    const thumb = page.getByRole("link", { name: new RegExp(NAMA) }).locator("img");
    await expect.poll(() => thumb.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    await expect(thumb).toHaveClass(/rounded-xl/);
    await page.goto(detailUrl);

    // A gallery photo leaves the profile photo alone (client, 8 Dec 2026).
    await galeri.getByRole("button", { name: "Tambah Foto" }).click();
    await page.getByLabel("Pilih dari Galeri").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG_1X1 });
    await expect(galeri).toContainText("1/9");
    await expect(foto).toBeVisible();

    // Revisi 1 §6.4: the full-screen viewer; Escape closes it without leaving the page.
    await galeri.getByRole("button", { name: /^Buka foto/ }).click();
    const viewer = page.getByRole("dialog", { name: "Foto 1 / 1" });
    await expect(viewer.getByRole("img")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(page).toHaveURL(detailUrl);

    // Manual delete with confirmation removes the gallery photo, not the profile photo.
    await galeri.getByRole("button", { name: /^Buka foto/ }).click();
    await viewer.getByRole("button", { name: "Hapus" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Hapus" }).click();
    await expect(viewer).toBeHidden();
    await expect(galeri).toContainText("0/9");
    await expect(foto).toBeVisible();

    await page.getByRole("link", { name: "Perbarui Data" }).click();
    for (let i = 0; i < 7; i++) await lanjut(page);
    await page.getByRole("checkbox", { name: "Setuju difoto" }).uncheck();
    await page.getByRole("button", { name: "Simpan Data" }).click();
    await openProfile(page);
    await expect(page).toHaveURL(detailUrl);
    await expect(page.getByTestId("hero-foto")).toContainText("Belum ada izin foto");
  });

  test("Data Tersimpan for an unknown id shows the not-found page", async ({ page }) => {
    await page.goto("/database/lansia/b0000000-0000-4000-8000-000000000099/tersimpan");
    await expect(page.getByText("Data lansia tidak ditemukan")).toBeVisible();
  });

  test("editing an unknown id shows the not-found page", async ({ page }) => {
    await page.goto("/database/lansia/b0000000-0000-4000-8000-000000000099/ubah");
    await expect(page.getByText("Data lansia tidak ditemukan")).toBeVisible();
  });

  test("nothing overflows at 390px with a filled form", async ({ page }) => {
    await page.goto("/database/lansia/baru");
    await fillRequiredSteps(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
