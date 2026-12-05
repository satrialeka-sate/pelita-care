import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LansiaPilihan } from "@/lib/data/kunjungan";
import { JadwalForm, type JadwalFormProps } from "./jadwal-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const TODAY = "2026-12-02";
const ENDAH = "a0000000-0000-4000-8000-000000000001";
const BUDI = "a0000000-0000-4000-8000-000000000002";
const KUNJUNGAN = "d0000000-0000-4000-8000-000000000001";

const SITI: LansiaPilihan = {
  id: "b0000000-0000-4000-8000-000000000001",
  kode: "PC-RW03-0001",
  nama_lengkap: "Siti Aminah",
  rt: "05",
  prioritas: "P1",
  patokan_rumah: "Sebelah Musholla Al-Ikhlas, pagar hijau",
  pic_relawan_id: ENDAH,
  foto_url: null,
};
const HARTO: LansiaPilihan = {
  ...SITI,
  id: "b0000000-0000-4000-8000-000000000002",
  kode: "PC-RW03-0002",
  nama_lengkap: "Suharto",
  prioritas: "P3",
  patokan_rumah: null,
  pic_relawan_id: BUDI,
};

function setup(props: Partial<JadwalFormProps> = {}) {
  const action = vi.fn<JadwalFormProps["action"]>().mockResolvedValue({ ok: true, id: KUNJUNGAN, tanggal: TODAY });
  const cari = vi.fn<JadwalFormProps["cari"]>().mockResolvedValue([HARTO]);
  render(
    <JadwalForm
      today={TODAY}
      relawan={[
        { id: ENDAH, nama: "Endah" },
        { id: BUDI, nama: "Budi" },
      ]}
      initialLansia={SITI}
      action={action}
      cari={cari}
      {...props}
    />,
  );
  return { action, cari, user: userEvent.setup() };
}

const relawan1 = () => screen.getByRole("combobox", { name: /relawan 1/i });
const relawan2 = () => screen.getByRole("combobox", { name: /relawan 2/i });

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByRole("combobox", { name: /jam/i }), "09:00");
  await user.click(screen.getByRole("checkbox", { name: "Berkunjung & ngobrol" }));
}

describe("JadwalForm (PRD 6.2, Figma 2.1)", () => {
  beforeEach(() => push.mockReset());

  it("shows the prefilled lansia card with code, RT, badge and landmark, and its PIC as Relawan 1", () => {
    setup();
    const card = screen.getByTestId("lansia-terpilih");
    expect(within(card).getByText("Siti Aminah")).toBeInTheDocument();
    expect(within(card).getByText("PC-RW03-0001 · RT 05")).toBeInTheDocument();
    expect(within(card).getByText("SA")).toBeInTheDocument();
    expect(within(card).getByText(/P1/)).toBeInTheDocument();
    expect(screen.getByText("Patokan: Sebelah Musholla Al-Ikhlas, pagar hijau")).toBeInTheDocument();
    expect(relawan1()).toHaveValue(ENDAH);
    expect(screen.getByRole("button", { name: /Kunjungan rutin/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText(/tanggal/i)).toHaveValue(TODAY);
    expect(screen.getByLabelText(/tanggal/i)).toHaveAttribute("min", TODAY);
  });

  it("shows an incomplete lansia with 'RT –', a grey avatar and 'Belum dinilai'", () => {
    setup({ initialLansia: { ...SITI, rt: null, prioritas: null } });
    const card = screen.getByTestId("lansia-terpilih");
    expect(within(card).getByText("PC-RW03-0001 · RT –")).toBeInTheDocument();
    expect(within(card).getByText("Belum dinilai")).toBeInTheDocument();
    expect(within(card).getByText("SA").className).toContain("bg-input");
  });

  it("shows the lansia's photo as a 48 px square (Revisi 1 §3.1)", () => {
    setup({ initialLansia: { ...SITI, foto_url: "https://x/thumb" } });
    const img = screen.getByTestId("lansia-terpilih").querySelector("img");
    expect(img).toHaveAttribute("src", "https://x/thumb");
    expect(img).toHaveClass("size-12", "rounded-xl");
  });

  it("saves the schedule and opens the schedule on that date", async () => {
    const { action, user } = setup();
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Antar berobat" }));
    await user.selectOptions(relawan2(), BUDI);
    await user.click(screen.getByRole("button", { name: /1 hari sebelum/ }));
    await user.type(screen.getByLabelText(/catatan untuk relawan/i), "Bawa tensimeter");
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith(`/kunjungan/jadwal?tanggal=${TODAY}`));
    expect(action).toHaveBeenCalledWith({
      lansia_id: SITI.id,
      tanggal: TODAY,
      jam: "09:00",
      jenis: "antar_berobat",
      rencana_kegiatan: ["ngobrol"],
      relawan_1_id: ENDAH,
      relawan_2_id: BUDI,
      pengingat: ["h_1"],
      catatan_relawan: "Bawa tensimeter",
    });
  });

  it("sends a later date and rejects one before today", async () => {
    const { action, user } = setup();
    await fillRequired(user);
    const tanggal = screen.getByLabelText(/tanggal/i);
    fireEvent.change(tanggal, { target: { value: "2026-12-01" } });
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByText("Tanggal tidak boleh sebelum hari ini")).toBeInTheDocument();
    expect(tanggal).toHaveFocus();

    fireEvent.change(tanggal, { target: { value: "2026-12-05" } });
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    await waitFor(() => expect(action).toHaveBeenCalledWith(expect.objectContaining({ tanggal: "2026-12-05" })));
  });

  it("checks the form before sending and focuses the first error", async () => {
    const { action, user } = setup({ initialLansia: null });
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByText("Pilih lansia yang dikunjungi")).toBeInTheDocument();
    expect(screen.getByText("Pilih jam kunjungan")).toBeInTheDocument();
    expect(screen.getByText("Pilih minimal satu kegiatan")).toBeInTheDocument();
    expect(screen.getByText("Pilih relawan 1")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: /cari lansia/i })).toHaveFocus();
    expect(action).not.toHaveBeenCalled();
  });

  it("keeps focus in the field being typed in after an error is shown (#76)", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByText("Pilih jam kunjungan")).toBeInTheDocument();
    const catatan = screen.getByLabelText(/catatan untuk relawan/i);
    await user.type(catatan, "Bawa tensimeter");
    expect(catatan).toHaveFocus();
    expect(catatan).toHaveValue("Bawa tensimeter");
  });

  it("clears a field's error once it is changed", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByText("Pilih jam kunjungan")).toBeInTheDocument();
    await user.selectOptions(screen.getByRole("combobox", { name: /jam/i }), "10:30");
    expect(screen.queryByText("Pilih jam kunjungan")).not.toBeInTheDocument();
  });

  it("searches lansia, picks one with its PIC, and can change it again", async () => {
    const { cari, user } = setup({ initialLansia: null });
    await user.type(screen.getByRole("searchbox", { name: /cari lansia/i }), "harto");
    await user.click(await screen.findByRole("button", { name: /Suharto/ }));
    await waitFor(() => expect(cari).toHaveBeenLastCalledWith("harto"));

    expect(within(screen.getByTestId("lansia-terpilih")).getByText("Suharto")).toBeInTheDocument();
    expect(screen.queryByText(/^Patokan:/)).not.toBeInTheDocument();
    expect(relawan1()).toHaveValue(BUDI);

    await user.click(screen.getByRole("button", { name: "Ganti" }));
    expect(screen.getByRole("searchbox", { name: /cari lansia/i })).toHaveFocus();
    expect(screen.queryByTestId("lansia-terpilih")).not.toBeInTheDocument();
  });

  it("keeps a Relawan 1 already chosen when a lansia is picked", async () => {
    const { user } = setup({ initialLansia: null });
    await user.selectOptions(relawan1(), ENDAH);
    await user.type(screen.getByRole("searchbox", { name: /cari lansia/i }), "harto");
    await user.click(await screen.findByRole("button", { name: /Suharto/ }));
    expect(relawan1()).toHaveValue(ENDAH);
  });

  it("does not search for blank text and says when nothing is found", async () => {
    const { cari, user } = setup({ initialLansia: null });
    const box = screen.getByRole("searchbox", { name: /cari lansia/i });
    await user.type(box, "  ");
    await new Promise((r) => setTimeout(r, 400));
    expect(cari).not.toHaveBeenCalled();

    cari.mockResolvedValueOnce([]);
    await user.type(box, "zzz");
    expect(await screen.findByText("Lansia tidak ditemukan.")).toBeInTheDocument();
  });

  it("shows a message when the search fails", async () => {
    const { cari, user } = setup({ initialLansia: null });
    cari.mockRejectedValueOnce(new Error("offline"));
    await user.type(screen.getByRole("searchbox", { name: /cari lansia/i }), "siti");
    expect(await screen.findByText("Pencarian gagal. Coba lagi.")).toBeInTheDocument();
  });

  it("makes 'Tidak perlu' exclusive among the reminders", async () => {
    const { user } = setup();
    const hari = screen.getByRole("button", { name: /1 hari sebelum/ });
    const jam = screen.getByRole("button", { name: /2 jam sebelum/ });
    const tidak = screen.getByRole("button", { name: /Tidak perlu/ });
    await user.click(hari);
    await user.click(jam);
    await user.click(tidak);
    expect(tidak).toHaveAttribute("aria-pressed", "true");
    expect(hari).toHaveAttribute("aria-pressed", "false");
    expect(jam).toHaveAttribute("aria-pressed", "false");
    await user.click(hari);
    expect(hari).toHaveAttribute("aria-pressed", "true");
    expect(tidak).toHaveAttribute("aria-pressed", "false");
    await user.click(hari);
    expect(hari).toHaveAttribute("aria-pressed", "false");
    await user.click(tidak);
    await user.click(tidak);
    expect(tidak).toHaveAttribute("aria-pressed", "false");
  });

  it("unchecks a planned activity", async () => {
    const { user } = setup();
    const box = screen.getByRole("checkbox", { name: "Berkunjung & ngobrol" });
    await user.click(box);
    await user.click(box);
    expect(box).not.toBeChecked();
  });

  it("shows server-side errors", async () => {
    const { action, user } = setup();
    action.mockResolvedValueOnce({ ok: false, errors: { form: "Lansia atau relawan tidak ditemukan." } });
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByText("Lansia atau relawan tidak ditemukan.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan Jadwal" })).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });

  it("shows a connection message when saving throws", async () => {
    const { action, user } = setup();
    action.mockRejectedValueOnce(new Error("offline"));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByText("Jadwal belum tersimpan. Periksa koneksi lalu coba lagi.")).toBeInTheDocument();
  });

  it("disables the buttons while saving", async () => {
    const { action, user } = setup();
    action.mockReturnValueOnce(new Promise(() => {}));
    await fillRequired(user);
    await user.click(screen.getByRole("button", { name: "Simpan Jadwal" }));
    expect(await screen.findByRole("button", { name: "Menyimpan…" })).toBeDisabled();
  });

  it("links Batal and the back button to the Kunjungan menu", () => {
    setup();
    expect(screen.getByRole("link", { name: "Batal" })).toHaveAttribute("href", "/kunjungan");
    expect(screen.getByRole("link", { name: "Kembali" })).toHaveAttribute("href", "/kunjungan");
  });
});
