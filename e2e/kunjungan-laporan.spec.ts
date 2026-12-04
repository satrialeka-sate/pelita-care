import { expect, test } from "@playwright/test";

// Writes to the local seeded Supabase stack (project mobile-chromium-writes).
// It creates its own visit (note "LAPORAN-E2E", deleted afterwards; a
// different mark from kunjungan-form.spec, which runs in parallel) and restores
// the lansia's last-visit date, so the read-only specs keep their seed.

const LANSIA = "b0000000-0000-4000-8000-000000000003";
// Yesterday in UTC is never after today in Jakarta, so the report can be sent.
const TANGGAL = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

function rest(path: string, init: RequestInit = {}) {
  const url = process.env.E2E_SUPABASE_URL;
  const key = process.env.E2E_SUPABASE_SECRET_KEY;
  if (!url?.startsWith("http://127.0.0.1") || !key) throw new Error("E2E must run against the local Supabase stack");
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, "content-type": "application/json", prefer: "return=representation", ...init.headers },
  });
}

let kunjunganId = "";
let terakhirAsli: string | null = null;

test.beforeAll(async () => {
  await rest("kunjungan?catatan_relawan=eq.LAPORAN-E2E", { method: "DELETE" });
  const lansia = await (await rest(`lansia?id=eq.${LANSIA}&select=tanggal_kunjungan_terakhir`)).json();
  terakhirAsli = lansia[0].tanggal_kunjungan_terakhir;
  const res = await rest("kunjungan", {
    method: "POST",
    body: JSON.stringify({
      lansia_id: LANSIA,
      tanggal: TANGGAL,
      jam: "10:00",
      jenis: "rutin",
      rencana_kegiatan: ["ngobrol"],
      relawan_1_id: "a0000000-0000-4000-8000-000000000001",
      catatan_relawan: "LAPORAN-E2E",
    }),
  });
  expect(res.ok).toBe(true);
  kunjunganId = (await res.json())[0].id;
});

test.afterAll(async () => {
  await rest("kunjungan?catatan_relawan=eq.LAPORAN-E2E", { method: "DELETE" });
  await rest(`lansia?id=eq.${LANSIA}`, {
    method: "PATCH",
    body: JSON.stringify({ tanggal_kunjungan_terakhir: terakhirAsli }),
  });
});

test.describe.configure({ mode: "serial" });

test.describe("Laporan Kunjungan (PRD 6.4-6.5)", () => {
  test("saves a draft, checks before sending, then sends", async ({ page }) => {
    await page.goto(`/kunjungan/${kunjunganId}/laporan`);
    await expect(page.getByRole("heading", { level: 1, name: "Laporan Kunjungan" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Berkunjung & ngobrol" })).toBeChecked();

    await page.getByLabel("Tekanan darah").fill("150/95");
    await page.getByRole("button", { name: "Simpan Draf" }).click();
    await expect(page.getByText("Draf tersimpan.")).toBeVisible();

    await page.getByRole("button", { name: "Kirim Laporan" }).click();
    await expect(page.getByText("Pilih kehadiran")).toBeVisible();

    await page.getByRole("button", { name: "Bertemu langsung" }).click();
    await page.getByRole("radio", { name: /Perlu perhatian/ }).check();
    await page.getByRole("button", { name: "Transportasi" }).click();
    await page.getByRole("button", { name: "Kirim Laporan" }).click();

    await expect(page).toHaveURL(`/kunjungan/${kunjunganId}/terkirim`);
    await expect(page.getByRole("heading", { level: 1, name: "Laporan terkirim" })).toBeVisible();
    await expect(page.getByText("Terima kasih, Rina Kartika!")).toBeVisible();
    await expect(page.getByText("Antar berobat")).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke Jadwal" })).toHaveAttribute(
      "href",
      `/kunjungan/jadwal?tanggal=${TANGGAL}`,
    );

    const [visit] = await (await rest(`kunjungan?id=eq.${kunjunganId}&select=status,tekanan_darah`)).json();
    expect(visit).toEqual({ status: "selesai", tekanan_darah: "150/95" });
    const [lansia] = await (await rest(`lansia?id=eq.${LANSIA}&select=tanggal_kunjungan_terakhir`)).json();
    expect(lansia.tanggal_kunjungan_terakhir >= TANGGAL).toBe(true);
  });

  test("a sent report opens read-only", async ({ page }) => {
    await page.goto(`/kunjungan/${kunjunganId}/laporan`);
    // Playwright's toBeDisabled ignores <fieldset>; the attribute disables every field inside.
    await expect(page.getByRole("group", { name: "Isi laporan" })).toHaveAttribute("disabled", "");
    await expect(page.getByRole("button", { name: "Bertemu langsung" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Kirim Laporan" })).toHaveCount(0);
    await expect(page.getByText("Tidak ada foto.")).toBeVisible();
  });

  test("an unknown visit shows the not-found page", async ({ page }) => {
    await page.goto("/kunjungan/d0000000-0000-4000-8000-0000000000ff/laporan");
    await expect(page.getByText("Data kunjungan tidak ditemukan")).toBeVisible();
  });
});
