import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LaporanData } from "@/lib/data/laporan";
import type { FotoActions } from "@/lib/foto-upload";
import { LaporanForm, type LaporanFormProps } from "./laporan-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// Canvas does not exist in jsdom; foto-olah has its own tests.
vi.mock("@/lib/foto-olah", () => ({
  olahFoto: async () => ({ ok: true, foto: { utama: new Blob(["u"]), thumb: new Blob(["t"]) } }),
}));

const ID = "d0000000-0000-4000-8000-000000000001";
const PATH = `kunjungan/${ID}/c0000000-0000-4000-8000-000000000001.jpg`;

const laporan = (overrides: Partial<LaporanData> = {}): LaporanData => ({
  id: ID,
  tanggal: "2026-11-18",
  jam: "09:00:00",
  status: "terjadwal",
  rencana_kegiatan: ["ngobrol", "cek_kesehatan"],
  kehadiran: null,
  kondisi: null,
  kegiatan_dilakukan: [],
  tekanan_darah: null,
  gula_darah: null,
  kebutuhan_baru: [],
  rekomendasi_prioritas: null,
  catatan_laporan: null,
  foto_url: null,
  ada_foto: false,
  galeriPenuh: null,
  lansia: {
    id: "b0000000-0000-4000-8000-000000000001",
    nama_lengkap: "Siti Aminah",
    prioritas: "P1",
    setuju_difoto: true,
    foto_url: null,
  },
  relawan: ["Endah"],
  ...overrides,
});

function setup(props: Partial<LaporanFormProps> = {}) {
  const action = vi.fn<LaporanFormProps["action"]>().mockResolvedValue({ ok: true, id: ID });
  const fotoActions = {
    minta: vi.fn<FotoActions["minta"]>().mockResolvedValue({ ok: true, path: PATH, signedUrl: "https://x/up", thumbSignedUrl: "https://x/up-t" }),
    simpan: vi.fn<FotoActions["simpan"]>().mockResolvedValue({ ok: true }),
  };
  render(<LaporanForm laporan={laporan()} action={action} fotoActions={fotoActions} {...props} />);
  return { action, fotoActions, user: userEvent.setup() };
}

const kirim = () => screen.getByRole("button", { name: "Kirim Laporan" });

describe("LaporanForm (PRD 6.4, Figma 2.3)", () => {
  beforeEach(() => push.mockReset());

  it("shows the visit card and ticks the planned activities", () => {
    setup();
    const card = screen.getByTestId("kunjungan-ringkas");
    expect(within(card).getByText("Siti Aminah")).toBeInTheDocument();
    expect(within(card).getByText("Rabu, 18 Nov 2026 · 09.00")).toBeInTheDocument();
    expect(within(card).getByText("Relawan: Endah")).toBeInTheDocument();
    expect(within(card).getByText("P1 · Sangat Tinggi")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Berkunjung & ngobrol" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Menanyakan kondisi kesehatan" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Mengingatkan jadwal berobat" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: /Tetap P1/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows 'Belum dinilai' and a grey avatar for a lansia without priority", () => {
    setup({ laporan: laporan({ lansia: { ...laporan().lansia, prioritas: null } }) });
    expect(screen.getByText("Belum dinilai")).toBeInTheDocument();
    expect(screen.getByText("SA").className).toContain("bg-input");
  });

  it("shows the lansia's photo in the visit card (Revisi 1 §3.1)", () => {
    setup({ laporan: laporan({ lansia: { ...laporan().lansia, foto_url: "https://x/thumb" } }) });
    const img = screen.getByTestId("kunjungan-ringkas").querySelector("img");
    expect(img).toHaveAttribute("src", "https://x/thumb");
    expect(img).toHaveClass("size-14", "rounded-xl");
  });

  it("asks for the condition only when the lansia was met", async () => {
    const { user } = setup();
    expect(screen.queryByRole("radiogroup", { name: /kondisi/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Bertemu langsung" }));
    expect(screen.getByRole("radiogroup", { name: /kondisi/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tidak di rumah" }));
    expect(screen.queryByRole("radiogroup", { name: /kondisi/i })).not.toBeInTheDocument();
  });

  it("checks the report before sending", async () => {
    const { action, user } = setup();
    await user.click(kirim());
    expect(await screen.findByText("Pilih kehadiran")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Bertemu langsung" }));
    expect(screen.queryByText("Pilih kehadiran")).not.toBeInTheDocument();
    await user.click(kirim());
    expect(await screen.findByText("Pilih kondisi saat kunjungan")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  // Types a lot; slow when the whole suite runs with coverage.
  it("sends the report and opens Laporan Terkirim", async () => {
    const { action, user } = setup();
    await user.click(screen.getByRole("button", { name: "Bertemu langsung" }));
    await user.click(screen.getByRole("radio", { name: /Perlu perhatian/ }));
    await user.click(screen.getByRole("checkbox", { name: "Menanyakan kondisi kesehatan" }));
    await user.click(screen.getByRole("checkbox", { name: "Mengingatkan jadwal berobat" }));
    await user.type(screen.getByLabelText("Tekanan darah"), "150/95");
    await user.type(screen.getByLabelText("Gula darah"), "140");
    await user.click(screen.getByRole("button", { name: "Pangan" }));
    await user.click(screen.getByRole("button", { name: "Naikkan" }));
    await user.type(screen.getByLabelText("Catatan kunjungan"), "Pusing 2 hari");
    await user.click(kirim());

    await waitFor(() => expect(push).toHaveBeenCalledWith(`/kunjungan/${ID}/terkirim`));
    expect(action).toHaveBeenCalledWith(
      ID,
      {
        kehadiran: "bertemu",
        kondisi: "perlu_perhatian",
        kegiatan_dilakukan: ["ngobrol", "ingatkan_berobat"],
        tekanan_darah: "150/95",
        gula_darah: "140",
        kebutuhan_baru: ["pangan"],
        rekomendasi_prioritas: "naikkan",
        catatan_laporan: "Pusing 2 hari",
      },
      true,
    );
  }, 15_000);

  it("saves an incomplete draft without leaving the page", async () => {
    const { action, user } = setup();
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    expect(await screen.findByText("Draf tersimpan.")).toBeInTheDocument();
    expect(action).toHaveBeenCalledWith(ID, expect.objectContaining({ kehadiran: "" }), false);
    expect(push).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Ditunda" }));
    expect(screen.queryByText("Draf tersimpan.")).not.toBeInTheDocument();
  });

  it("resumes a saved draft", () => {
    setup({ laporan: laporan({ kehadiran: "bertemu", kondisi: "darurat", kebutuhan_baru: ["rumah"] }) });
    expect(screen.getByRole("button", { name: "Bertemu langsung" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("radio", { name: /Darurat/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Rumah" })).toHaveAttribute("aria-pressed", "true");
  });

  it("uploads the chosen photo before sending", async () => {
    const put = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    const { action, fotoActions, user } = setup();
    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    await user.click(screen.getByRole("button", { name: "Ditunda" }));
    await user.click(kirim());
    await waitFor(() => expect(action).toHaveBeenCalled());
    expect(fotoActions.minta).toHaveBeenCalledWith(ID);
    expect(fotoActions.simpan).toHaveBeenCalledWith(ID, PATH, "2026-11-18");
    expect(put).toHaveBeenCalledWith("https://x/up", expect.objectContaining({ method: "PUT" }));
  });

  it("stops when the photo upload fails", async () => {
    const { action, fotoActions, user } = setup();
    fotoActions.minta.mockResolvedValueOnce({ ok: false, error: "Foto hanya boleh diunggah bila lansia setuju difoto" });
    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    expect(await screen.findByText("Foto hanya boleh diunggah bila lansia setuju difoto")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Hapus foto" }));
    expect(screen.queryByText("Foto hanya boleh diunggah bila lansia setuju difoto")).not.toBeInTheDocument();
  });

  it("treats a crashing photo action as a failed upload", async () => {
    const { action, fotoActions, user } = setup();
    fotoActions.minta.mockRejectedValueOnce(new Error("offline"));
    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    expect(await screen.findByText("Foto gagal diunggah.")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  // Revisi 1 §6.1 no. 4: a report photo can push the oldest one out of the gallery.
  it("warns before a photo pushes the oldest one out of a full gallery", async () => {
    const { user } = setup({ laporan: laporan({ galeriPenuh: "2026-10-01" }) });
    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    const sheet = await screen.findByRole("dialog", { name: "Galeri sudah penuh" });
    expect(sheet).toHaveTextContent("Galeri sudah penuh (9 foto). Foto tanggal 1 Okt 2026 akan dihapus otomatis.");
    expect(screen.queryByRole("img", { name: "Pratinjau foto" })).not.toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Pratinjau foto" })).not.toBeInTheDocument();

    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Lanjutkan" }));
    expect(await screen.findByRole("img", { name: "Pratinjau foto" })).toBeInTheDocument();
  });

  it("does not warn again once the report has its own photo", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    const { action, user } = setup({ laporan: laporan({ galeriPenuh: "2026-10-01" }) });
    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Lanjutkan" }));
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    await waitFor(() => expect(action).toHaveBeenCalled());
    await user.upload(screen.getByLabelText("Galeri"), new File(["x"], "f.jpg", { type: "image/jpeg" }));
    expect(await screen.findByRole("img", { name: "Pratinjau foto" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("explains why there is no photo without consent", () => {
    setup({ laporan: laporan({ lansia: { ...laporan().lansia, setuju_difoto: false } }) });
    expect(screen.getByText("Lansia tidak setuju difoto, jadi foto tidak bisa ditambahkan.")).toBeInTheDocument();
    expect(screen.getByLabelText("Galeri")).toBeDisabled();
  });

  it("shows server errors and a connection message", async () => {
    const { action, user } = setup();
    action.mockResolvedValueOnce({ ok: false, errors: { form: "Laporan ini sudah dikirim atau tidak ditemukan." } });
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    expect(await screen.findByText("Laporan ini sudah dikirim atau tidak ditemukan.")).toBeInTheDocument();

    action.mockRejectedValueOnce(new Error("offline"));
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    expect(await screen.findByText("Laporan belum tersimpan. Periksa koneksi lalu coba lagi.")).toBeInTheDocument();
  });

  it("focuses a text field named in a server error", async () => {
    const { action, user } = setup();
    action.mockResolvedValueOnce({ ok: false, errors: { tekanan_darah: "Maksimal 20 karakter" } });
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    await waitFor(() => expect(screen.getByLabelText("Tekanan darah")).toHaveFocus());
  });

  it("disables both buttons while saving", async () => {
    const { action, user } = setup();
    action.mockReturnValueOnce(new Promise(() => {}));
    await user.click(screen.getByRole("button", { name: "Simpan Draf" }));
    expect(await screen.findByRole("button", { name: "Menyimpan…" })).toBeDisabled();
    expect(kirim()).toBeDisabled();
  });

  it("keeps focus in the field being typed in after an error (#76)", async () => {
    const { user } = setup();
    await user.click(kirim());
    const catatan = screen.getByLabelText("Catatan kunjungan");
    await user.type(catatan, "abc");
    expect(catatan).toHaveFocus();
  });

  it("shows a sent report read-only with its photo", () => {
    setup({
      laporan: laporan({
        status: "selesai",
        kehadiran: "bertemu",
        kondisi: "baik",
        kegiatan_dilakukan: ["ngobrol"],
        rekomendasi_prioritas: "tetap",
        foto_url: "https://signed/x.jpg",
      }),
    });
    expect(screen.getByRole("heading", { level: 1, name: "Laporan Kunjungan" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Isi laporan" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Kirim Laporan" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/ambil atau unggah foto/i)).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto kunjungan" })).toHaveAttribute("src", "https://signed/x.jpg");
    expect(screen.getByRole("link", { name: "Kembali ke Jadwal" })).toHaveAttribute(
      "href",
      "/kunjungan/jadwal?tanggal=2026-11-18",
    );
  });

  it("a sent report without a photo says so", () => {
    setup({ laporan: laporan({ status: "selesai", kehadiran: "ditunda" }) });
    expect(screen.getByText("Tidak ada foto.")).toBeInTheDocument();
  });

  // Revisi 1 §6.6: the report photo lives in the gallery and can be pushed out.
  it("a sent report whose photo left the gallery says so", () => {
    setup({ laporan: laporan({ status: "selesai", kehadiran: "ditunda", ada_foto: true }) });
    expect(screen.getByText("Foto kunjungan sudah tidak ada di galeri.")).toBeInTheDocument();
    expect(screen.queryByText("Tidak ada foto.")).not.toBeInTheDocument();
  });

  it("the back button returns to that day's schedule", () => {
    setup();
    expect(screen.getByRole("link", { name: "Kembali" })).toHaveAttribute("href", "/kunjungan/jadwal?tanggal=2026-11-18");
  });
});
