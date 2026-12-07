import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { olahFoto, type FotoBaru } from "@/lib/foto-olah";
import { emptyDraft, type LansiaDraft } from "@/lib/lansia-schema";
import { STEPS, type StepProps } from "./steps";

const TODAY = "2026-12-02";
const RELAWAN = [
  { id: "a0000000-0000-4000-8000-000000000001", nama: "Rina Kartika" },
  { id: "a0000000-0000-4000-8000-000000000002", nama: "Endah" },
];

let latest: LansiaDraft;
let latestFoto: FotoBaru | null;

/** Renders one step with real state, so typing and tapping update the draft. */
function Harness({
  step,
  initial = {},
  errors = {},
  adaFoto = false,
}: {
  step: number;
  initial?: Partial<LansiaDraft>;
  errors?: Record<string, string>;
  adaFoto?: boolean;
}) {
  const [draft, setDraft] = useState<LansiaDraft>({ ...emptyDraft(TODAY), ...initial });
  const [foto, setFoto] = useState<FotoBaru | null>(null);
  useEffect(() => {
    latest = draft;
    latestFoto = foto;
  });
  const { Component } = STEPS[step - 1];
  const set: StepProps["set"] = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  return (
    <Component
      draft={draft}
      errors={errors}
      set={set}
      today={TODAY}
      relawan={RELAWAN}
      foto={foto}
      setFoto={setFoto}
      adaFoto={adaFoto}
    />
  );
}

const jpeg = (size = 2000) => new File([new Uint8Array(size)], "foto.jpg", { type: "image/jpeg" });
const OLAHAN: FotoBaru = { utama: new Blob(["u"], { type: "image/jpeg" }), thumb: new Blob(["t"], { type: "image/jpeg" }) };

// Canvas does not exist in jsdom; foto-olah has its own tests.
vi.mock("@/lib/foto-olah", () => ({
  olahFoto: vi.fn(async (file: File) =>
    file.size > 20 * 1024 * 1024 ? { ok: false, error: "Ukuran foto maksimal 20 MB" } : { ok: true, foto: OLAHAN },
  ),
}));

describe("step 1 · Foto Profil (Revisi 1 §6.5)", () => {
  beforeEach(() => {
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:preview"), revokeObjectURL: vi.fn() }));
  });

  const consent = () => screen.getByRole("checkbox", { name: "Lansia atau wali setuju difoto" });

  it("comes first on step 1: an empty 120 px box, buttons off until consent is ticked", () => {
    render(<Harness step={1} />);
    const card = screen.getByRole("group", { name: "Foto Profil" });
    expect(card.compareDocumentPosition(screen.getByLabelText("Nama Lengkap *"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(card).getByTestId("foto-kotak")).toHaveClass("size-30");
    expect(within(card).getByLabelText("Ambil Foto")).toBeDisabled();
    expect(within(card).getByLabelText("Galeri")).toBeDisabled();
    expect(consent()).not.toBeChecked();
  });

  // The same field as "Setuju difoto" on step 8.
  it("ticks consent to be photographed for the whole form and enables the buttons", async () => {
    render(<Harness step={1} />);
    await userEvent.click(consent());
    expect(latest.setuju_difoto).toBe(true);
    expect(screen.getByLabelText("Ambil Foto")).toBeEnabled();
    expect(screen.getByLabelText("Ambil Foto")).toHaveAttribute("capture", "environment");
    expect(screen.getByLabelText("Galeri")).not.toHaveAttribute("capture");
  });

  it("shows consent given on step 8", () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    expect(consent()).toBeChecked();
  });

  it.each(["Ambil Foto", "Galeri"])("processes a photo from %s, previews it 120 px and dates it today", async (label) => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    const file = jpeg();
    await userEvent.upload(screen.getByLabelText(label), file);
    expect(olahFoto).toHaveBeenCalledWith(file);
    expect(latestFoto).toBe(OLAHAN);
    expect(latest.tanggal_foto).toBe(TODAY);
    expect(URL.createObjectURL).toHaveBeenCalledWith(OLAHAN.thumb);
    const preview = await screen.findByRole("img", { name: "Pratinjau foto" });
    expect(preview).toHaveAttribute("src", "blob:preview");
    expect(preview).toHaveClass("size-30", "rounded-2xl", "object-cover");
    expect(screen.getByLabelText("Tanggal Foto")).toHaveValue(TODAY);
  });

  it("keeps a date already set when picking a photo", async () => {
    render(<Harness step={1} initial={{ setuju_difoto: true, tanggal_foto: "2026-11-30" }} />);
    await userEvent.upload(screen.getByLabelText("Galeri"), jpeg());
    expect(latest.tanggal_foto).toBe("2026-11-30");
  });

  it("replaces the photo with Ganti and removes it with Hapus", async () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    await userEvent.upload(screen.getByLabelText("Galeri"), jpeg());
    const ganti = await screen.findByLabelText("Ganti");
    expect(ganti).toHaveAttribute("accept", "image/*");
    vi.mocked(olahFoto).mockClear();
    await userEvent.upload(ganti, jpeg());
    expect(olahFoto).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(latestFoto).toBeNull();
    expect(screen.queryByRole("img", { name: "Pratinjau foto" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Galeri")).toBeEnabled();
  });

  it("ignores a closed file picker (no file)", () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    fireEvent.change(screen.getByLabelText("Galeri"), { target: { files: [] } });
    expect(latestFoto).toBeNull();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("refuses a photo that cannot be processed, with a message", async () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    await userEvent.upload(screen.getByLabelText("Galeri"), jpeg(20 * 1024 * 1024 + 1));
    expect(latestFoto).toBeNull();
    expect(await screen.findByRole("alert")).toHaveTextContent("Ukuran foto maksimal 20 MB");
  });

  it("drops the chosen photo when consent is withdrawn", async () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    await userEvent.upload(screen.getByLabelText("Galeri"), jpeg());
    await userEvent.click(consent());
    expect(latestFoto).toBeNull();
    expect(latest.setuju_difoto).toBe(false);
  });

  // Revisi 1 §6.5: a new photo joins the gallery, the old ones stay.
  it("says a new photo joins the gallery when editing", () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} adaFoto />);
    expect(screen.getByRole("group", { name: "Foto Profil" })).toHaveTextContent(
      "Foto baru akan ditambahkan ke galeri; foto lama tetap tersimpan.",
    );
  });

  it("hides the photo date while there is no photo", () => {
    render(<Harness step={1} initial={{ setuju_difoto: true }} />);
    expect(screen.queryByLabelText("Tanggal Foto")).not.toBeInTheDocument();
  });

  it("shows photo errors from the form", async () => {
    render(
      <Harness
        step={1}
        initial={{ setuju_difoto: true, tanggal_foto: "" }}
        errors={{ foto: "Data tersimpan, tapi foto gagal diunggah.", tanggal_foto: "Isi tanggal foto" }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Data tersimpan, tapi foto gagal diunggah.");
    await userEvent.upload(screen.getByLabelText("Galeri"), jpeg());
    expect(await screen.findByText("Isi tanggal foto")).toBeInTheDocument();
  });
});

describe("step 8 · no photo block any more (Revisi 1 §6.5)", () => {
  it("keeps only the consent box for photos", () => {
    render(<Harness step={8} />);
    expect(screen.getByRole("checkbox", { name: "Setuju difoto" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Galeri")).not.toBeInTheDocument();
    expect(screen.queryByText("Foto Terakhir")).not.toBeInTheDocument();
  });

  it("withdrawing consent here also drops a chosen photo", async () => {
    render(<Harness step={8} initial={{ setuju_difoto: true }} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Setuju difoto" }));
    expect(latest.setuju_difoto).toBe(false);
    expect(latestFoto).toBeNull();
  });
});

describe("STEPS", () => {
  it("has the eight titles from PRD 5.5 in order", () => {
    expect(STEPS.map((s) => s.title)).toEqual([
      "Identitas & Status",
      "Alamat & Tempat Tinggal",
      "Kontak Darurat",
      "Kesehatan",
      "Kebutuhan",
      "Ekonomi & Bantuan",
      "Prioritas & Pendampingan",
      "Foto & Persetujuan",
    ]);
  });
});

describe("step 1 · Identitas & Status", () => {
  it("fills the fields and computes the age (read-only)", async () => {
    render(<Harness step={1} />);
    expect(screen.getByLabelText("Tanggal Pendataan")).toHaveValue(TODAY);
    expect(screen.getByRole("button", { name: "Aktif" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.type(screen.getByLabelText("Nama Lengkap *"), "Siti Aminah");
    await userEvent.type(screen.getByLabelText("Nama Panggilan"), "Mbah Siti");
    await userEvent.type(screen.getByLabelText("NIK KTP"), "9999010101450001");
    await userEvent.click(screen.getByRole("button", { name: "Perempuan" }));
    await userEvent.click(screen.getByRole("button", { name: "Pindah" }));
    await userEvent.type(screen.getByLabelText("Tanggal Lahir"), "1948-03-14");

    expect(latest).toMatchObject({
      nama_lengkap: "Siti Aminah",
      nama_panggilan: "Mbah Siti",
      nik: "9999010101450001",
      jenis_kelamin: "P",
      status: "pindah",
      tanggal_lahir: "1948-03-14",
    });
    expect(screen.getByLabelText("Usia")).toHaveValue("78 tahun");
    expect(screen.getByLabelText("Usia")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("NIK KTP")).toHaveAttribute("inputmode", "numeric");
  });

  // #119: Agama after the age, the six recognised religions as chips.
  it("picks Agama from the six recognised religions", async () => {
    render(<Harness step={1} />);
    const group = screen.getByRole("group", { name: "Agama" });
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Islam",
      "Kristen",
      "Katolik",
      "Hindu",
      "Buddha",
      "Konghucu",
    ]);
    await userEvent.click(within(group).getByRole("button", { name: "Katolik" }));
    expect(latest.agama).toBe("katolik");
  });

  it("leaves the age empty until a birth date is set", () => {
    render(<Harness step={1} />);
    expect(screen.getByLabelText("Usia")).toHaveValue("");
  });

  it("changes the survey date", async () => {
    render(<Harness step={1} />);
    const input = screen.getByLabelText("Tanggal Pendataan");
    await userEvent.clear(input);
    await userEvent.type(input, "2026-11-18");
    expect(latest.tanggal_pendataan).toBe("2026-11-18");
  });

  it("shows errors under their fields", () => {
    render(<Harness step={1} errors={{ nik: "NIK harus 16 angka", jenis_kelamin: "Pilih jenis kelamin" }} />);
    expect(screen.getByLabelText("NIK KTP")).toHaveAccessibleDescription("NIK harus 16 angka");
    expect(screen.getByRole("group", { name: "Jenis Kelamin" })).toHaveAccessibleDescription("Pilih jenis kelamin");
  });
});

describe("step 2 · Alamat & Tempat Tinggal", () => {
  it("fills the address, RT, landmark and living situation", async () => {
    render(<Harness step={2} />);
    await userEvent.type(screen.getByLabelText("Alamat Lengkap"), "Jl. Cempaka Putih Barat XIV No. 21");
    await userEvent.selectOptions(screen.getByLabelText("RT"), "05");
    await userEvent.type(screen.getByLabelText("Patokan Rumah"), "Sebelah musholla");
    await userEvent.click(screen.getByRole("radio", { name: /Bersama keluarga/ }));
    await userEvent.type(screen.getByLabelText("Tinggal Bersama Siapa"), "Anak dan cucu");
    expect(latest).toMatchObject({
      alamat: "Jl. Cempaka Putih Barat XIV No. 21",
      rt: "05",
      patokan_rumah: "Sebelah musholla",
      status_tinggal: "keluarga",
      tinggal_bersama: "Anak dan cucu",
    });
    expect(screen.getByLabelText("RW")).toHaveValue("03");
    expect(screen.getByLabelText("RW")).toHaveAttribute("readonly");
  });
});

describe("step 3 · Kontak Darurat", () => {
  it("fills both contacts", async () => {
    render(<Harness step={3} />);
    const k1 = screen.getByRole("group", { name: "Kontak Darurat 1" });
    await userEvent.type(within(k1).getByLabelText("Nama Kontak"), "Rina");
    await userEvent.selectOptions(within(k1).getByLabelText("Hubungan dengan Lansia"), "Anak");
    await userEvent.type(within(k1).getByLabelText("No. HP"), "081312342210");
    await userEvent.click(within(k1).getByRole("checkbox", { name: "Nomor aktif & bersedia dihubungi" }));

    const k2 = screen.getByRole("group", { name: "Kontak Darurat 2" });
    await userEvent.type(within(k2).getByLabelText("Nama Kontak"), "Hasan");

    expect(latest.kontak_1).toEqual({ nama: "Rina", hubungan: "Anak", no_hp: "081312342210", terverifikasi: true });
    expect(latest.kontak_2.nama).toBe("Hasan");
    expect(within(k1).getByLabelText("No. HP")).toHaveAttribute("type", "tel");
  });

  it("keeps an older relationship value that is not in the list", () => {
    render(<Harness step={3} initial={{ kontak_1: { nama: "A", hubungan: "anak", no_hp: "", terverifikasi: false } }} />);
    const k1 = screen.getByRole("group", { name: "Kontak Darurat 1" });
    expect(within(k1).getByLabelText("Hubungan dengan Lansia")).toHaveValue("anak");
  });

  it("shows nested errors", () => {
    render(<Harness step={3} errors={{ "kontak_2.no_hp": "Nomor HP harus diawali 08 atau +62" }} />);
    const k2 = screen.getByRole("group", { name: "Kontak Darurat 2" });
    expect(within(k2).getByLabelText("No. HP")).toHaveAccessibleDescription("Nomor HP harus diawali 08 atau +62");
  });
});

describe("step 4 · Kesehatan", () => {
  it("records health screening (not a diagnosis)", async () => {
    render(<Harness step={4} />);
    expect(screen.getByRole("note")).toHaveTextContent("Bukan diagnosis medis");
    await userEvent.selectOptions(screen.getByLabelText("Faskes Rujukan"), "Puskesmas Cempaka Putih");
    await userEvent.selectOptions(screen.getByLabelText("Status BPJS / Jaminan"), "bpjs_pbi");
    await userEvent.type(screen.getByLabelText("Penyakit / Kondisi Saat Ini"), "Hipertensi");
    await userEvent.click(screen.getByRole("radio", { name: /Berat/ }));
    await userEvent.click(screen.getByRole("button", { name: "Perlu bantuan sebagian" }));
    await userEvent.click(screen.getByRole("button", { name: "Tinggi" }));
    expect(latest).toMatchObject({
      faskes_rujukan: "Puskesmas Cempaka Putih",
      status_jaminan: "bpjs_pbi",
      penyakit_kondisi: "Hipertensi",
      tingkat_kondisi: "berat",
      mobilitas: "bantuan_sebagian",
      risiko_jatuh: "tinggi",
    });
  });

  it("makes 'Tidak ada' and the aids exclude each other", async () => {
    render(<Harness step={4} />);
    const group = screen.getByRole("group", { name: "Alat Bantu (boleh lebih dari satu)" });
    await userEvent.click(within(group).getByRole("button", { name: "Tongkat" }));
    await userEvent.click(within(group).getByRole("button", { name: "Kacamata" }));
    expect(latest.alat_bantu).toEqual(["tongkat", "kacamata"]);
    await userEvent.click(within(group).getByRole("button", { name: "Tidak ada" }));
    expect(latest.alat_bantu).toEqual(["tidak_ada"]);
    await userEvent.click(within(group).getByRole("button", { name: "Walker" }));
    expect(latest.alat_bantu).toEqual(["walker"]);
  });
});

describe("step 5 · Kebutuhan", () => {
  it("asks for a note only for checked needs", async () => {
    render(<Harness step={5} />);
    expect(screen.queryByLabelText("Keterangan")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Kebutuhan pangan" }));
    await userEvent.type(screen.getByLabelText("Keterangan"), "Bantuan beras");
    expect(latest).toMatchObject({ butuh_pangan: true, ket_pangan: "Bantuan beras" });
  });

  it("shows the note error", () => {
    render(<Harness step={5} initial={{ butuh_rumah: true }} errors={{ ket_rumah: "Tuliskan keterangan kebutuhan" }} />);
    expect(screen.getByLabelText("Keterangan")).toHaveAccessibleDescription("Tuliskan keterangan kebutuhan");
  });
});

describe("step 6 · Ekonomi & Bantuan", () => {
  it("warns about sensitive data and fills the economy fields", async () => {
    render(<Harness step={6} />);
    expect(screen.getByRole("note")).toHaveTextContent("Jangan catat PIN, kata sandi, atau nomor rekening.");
    await userEvent.selectOptions(screen.getByLabelText("Sumber Pendapatan Utama"), "bantuan_keluarga");
    await userEvent.selectOptions(screen.getByLabelText("Sumber Pendapatan Tambahan"), "tidak_ada");
    await userEvent.click(screen.getByRole("button", { name: "< Rp1 juta" }));
    await userEvent.selectOptions(screen.getByLabelText("Penanggung Biaya Utama"), "anak");
    await userEvent.click(screen.getByRole("radio", { name: /Rentan/ }));
    await userEvent.type(screen.getByLabelText("Status Bantuan Sosial"), "PKH");
    expect(latest).toMatchObject({
      sumber_pendapatan_utama: "bantuan_keluarga",
      sumber_pendapatan_tambahan: "tidak_ada",
      rentang_pendapatan: "kurang_1jt",
      penanggung_biaya: "anak",
      kondisi_ekonomi: "rentan",
      status_bansos: "PKH",
    });
  });

  it("suggests common social aid programmes but allows free text", () => {
    render(<Harness step={6} />);
    const input = screen.getByLabelText("Status Bantuan Sosial");
    const list = document.getElementById(input.getAttribute("list")!);
    expect([...list!.querySelectorAll("option")].map((o) => o.value)).toContain("BPNT");
  });
});

describe("step 7 · Prioritas & Pendampingan", () => {
  it("shows the suggestion from earlier answers, not from age", () => {
    render(<Harness step={7} initial={{ tingkat_kondisi: "berat", tanggal_lahir: "1930-01-01" }} />);
    expect(screen.getAllByRole("note")[0]).toHaveTextContent("Jangan hanya berdasarkan usia");
    const saran = screen.getByRole("region", { name: "Saran dari isian Anda" });
    expect(saran).toHaveTextContent("Tingkat kondisi berat");
    expect(saran).toHaveTextContent("P1 · Sangat Tinggi");
  });

  // Revisi 1 §5.1 no. 6
  it("asks for the screening level before suggesting a priority", () => {
    render(<Harness step={7} initial={{ tingkat_kondisi: "" }} />);
    const saran = screen.getByRole("region", { name: "Saran dari isian Anda" });
    expect(saran).toHaveTextContent("Isi tingkat kondisi di langkah 4 untuk melihat saran.");
    expect(saran).not.toHaveTextContent("P4");
  });

  it("fills priority, reason, last visit, PIC and the restricted note", async () => {
    render(<Harness step={7} />);
    await userEvent.click(screen.getByRole("radio", { name: /P2 · Tinggi/ }));
    await userEvent.type(screen.getByLabelText("Alasan Prioritas"), "Kondisi sedang, tinggal sendiri");
    await userEvent.type(screen.getByLabelText("Tanggal Kunjungan Terakhir"), "2026-11-12");
    await userEvent.selectOptions(screen.getByLabelText("PIC / Relawan"), "Endah");
    await userEvent.type(screen.getByLabelText("Catatan Terbatas"), "Lebih nyaman pagi hari");
    expect(latest).toMatchObject({
      prioritas: "P2",
      alasan_prioritas: "Kondisi sedang, tinggal sendiri",
      tanggal_kunjungan_terakhir: "2026-11-12",
      pic_relawan_id: RELAWAN[1].id,
      catatan_terbatas: "Lebih nyaman pagi hari",
    });
  });
});

describe("step 8 · Foto & Persetujuan", () => {
  it("records consent and who gave it", async () => {
    render(<Harness step={8} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Setuju didata oleh Pelita Care" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Setuju difoto" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Setuju kontak darurat dihubungi" }));
    await userEvent.selectOptions(screen.getByLabelText("Yang Memberi Persetujuan"), "wali");
    expect(latest).toMatchObject({ setuju_didata: true, setuju_difoto: true, setuju_kontak: true, pemberi_persetujuan: "wali" });
  });

  it("shows the consent error", () => {
    render(<Harness step={8} errors={{ setuju_didata: "Data hanya boleh disimpan bila lansia atau wali setuju didata" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("setuju didata");
  });

  it("summarises the profile before saving", () => {
    render(
      <Harness
        step={8}
        initial={{
          nama_lengkap: "Siti Aminah",
          nama_panggilan: "Mbah Siti",
          rt: "05",
          tingkat_kondisi: "berat",
          risiko_jatuh: "tinggi",
          pic_relawan_id: RELAWAN[1].id,
          prioritas: "P1",
        }}
      />,
    );
    const ringkasan = screen.getByRole("region", { name: "Ringkasan sebelum disimpan" });
    expect(ringkasan).toHaveTextContent("Siti Aminah (Mbah Siti)");
    expect(ringkasan).toHaveTextContent("05 / 03");
    expect(ringkasan).toHaveTextContent("Berat · risiko jatuh tinggi");
    expect(ringkasan).toHaveTextContent("Endah");
    expect(ringkasan).toHaveTextContent("P1 · Sangat Tinggi");
  });

  it("shows dashes for what is not filled in yet", () => {
    render(<Harness step={8} />);
    const ringkasan = screen.getByRole("region", { name: "Ringkasan sebelum disimpan" });
    expect(within(ringkasan).getAllByText("—").length).toBeGreaterThanOrEqual(4);
  });
});

// Revisi 1 §5.4: the asterisk is only on Nama Lengkap.
describe("required marker", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])("step %i marks nothing but Nama Lengkap", (step) => {
    const { container } = render(<Harness step={step} />);
    const marked = [...container.querySelectorAll("label, legend")]
      .map((el) => el.textContent ?? "")
      .filter((t) => t.trim().endsWith("*"));
    expect(marked).toEqual(step === 1 ? ["Nama Lengkap *"] : []);
  });
});
