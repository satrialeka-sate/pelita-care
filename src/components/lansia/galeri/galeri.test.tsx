import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GaleriFoto } from "@/lib/data/foto";
import { uploadFoto } from "@/lib/foto-upload";
import { GaleriCard, GaleriProvider, HeroFoto, type GaleriActions } from "./galeri";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const OLAHAN = { utama: new Blob(["u"]), thumb: new Blob(["t"]) };
// Canvas does not exist in jsdom; foto-olah has its own tests.
vi.mock("@/lib/foto-olah", () => ({
  olahFoto: vi.fn(async (file: File) =>
    file.name === "rusak.heic" ? { ok: false, error: "Format foto tidak didukung. Coba foto lain." } : { ok: true, foto: OLAHAN },
  ),
}));
vi.mock("@/lib/foto-upload", () => ({ uploadFoto: vi.fn(async () => null) }));

const LANSIA = "b0000000-0000-4000-8000-000000000001";
const TODAY = "2026-12-05";
const foto = (n: number, kunjunganTanggal: string | null = null): GaleriFoto => ({
  id: `f0000000-0000-4000-8000-00000000000${n}`,
  thumbUrl: `https://x/${n}t`,
  tanggal: `2026-11-0${n}`,
  kunjunganTanggal,
});
// Newest first, as getGaleri returns them.
const fotos = (count: number) => Array.from({ length: count }, (_, i) => foto(count - i));

function setup({
  list = fotos(2),
  heroUrl = "https://x/hero",
  bolehFoto = true,
  prioritas = "P1" as string | null,
} = {}) {
  const actions: GaleriActions = {
    minta: vi.fn(),
    simpan: vi.fn(),
    hapus: vi.fn(async () => ({ ok: true as const })),
    utama: vi.fn(async (id: string) => `https://x/utama/${id.slice(-1)}`),
  };
  render(
    <GaleriProvider
      lansiaId={LANSIA}
      nama="Siti Aminah"
      prioritas={prioritas}
      bolehFoto={bolehFoto}
      today={TODAY}
      galeri={{ fotos: list, heroUrl: list.length ? heroUrl : null }}
      actions={actions}
    >
      <HeroFoto />
      <GaleriCard />
    </GaleriProvider>,
  );
  return { actions, user: userEvent.setup() };
}

const card = () => screen.getByRole("region", { name: "Foto" });
const viewer = () => screen.getByRole("dialog", { name: /Foto \d+ \/ \d+/ });

beforeEach(() => {
  refresh.mockReset();
  vi.mocked(uploadFoto).mockClear();
});

describe("HeroFoto (Revisi 1 §3.2; KTP-style per client mockup, #118)", () => {
  it("shows the newest main photo, 150 px wide at 5:4, and opens the viewer on it", async () => {
    const { user } = setup();
    const img = screen.getByRole("img", { name: "Foto Siti Aminah" });
    expect(img).toHaveAttribute("src", "https://x/hero");
    expect(img).toHaveClass("aspect-[5/4]", "w-full", "rounded-2xl", "object-cover");
    expect(screen.getByTestId("hero-foto")).toHaveClass("w-[150px]", "shrink-0");
    // The mockup shows the photo alone, without a date label on it.
    expect(screen.queryByText("Foto 2 Nov 2026")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Buka foto Siti Aminah" }));
    expect(viewer()).toHaveAccessibleName("Foto 1 / 2");
  });

  it("shows the new main photo after a refresh brings a newer photo", () => {
    const props = (list: GaleriFoto[], heroUrl: string) => ({
      lansiaId: LANSIA,
      nama: "Siti Aminah",
      prioritas: "P1",
      bolehFoto: true,
      today: TODAY,
      galeri: { fotos: list, heroUrl },
      actions: { minta: vi.fn(), simpan: vi.fn(), hapus: vi.fn(), utama: vi.fn(async () => null) },
    });
    const { rerender } = render(<GaleriProvider {...props([foto(1)], "https://x/hero1")}><HeroFoto /></GaleriProvider>);
    rerender(<GaleriProvider {...props([foto(2), foto(1)], "https://x/hero2")}><HeroFoto /></GaleriProvider>);
    expect(screen.getByRole("img", { name: "Foto Siti Aminah" })).toHaveAttribute("src", "https://x/hero2");
  });

  it("falls back to the thumbnail, or no image at all, when a URL is missing", () => {
    setup({ list: [foto(2), { ...foto(1), thumbUrl: null }], heroUrl: null as unknown as string });
    expect(screen.getByRole("img", { name: "Foto Siti Aminah" })).toHaveAttribute("src", "https://x/2t");
    expect(within(card()).getAllByRole("button", { name: /^Buka foto/ })[1].querySelector("img")).not.toHaveAttribute("src");
    cleanup();
    setup({ list: [{ ...foto(1), thumbUrl: null }], heroUrl: null as unknown as string });
    expect(screen.getByRole("img", { name: "Foto Siti Aminah" })).not.toHaveAttribute("src");
  });

  it("shows initials in the same 5:4 box when there is no photo yet; adding is in the Foto card", () => {
    setup({ list: [], prioritas: null });
    const hero = screen.getByTestId("hero-foto");
    expect(hero).toHaveClass("w-[150px]", "shrink-0", "aspect-[5/4]");
    expect(within(hero).getByText("SA")).toHaveClass("bg-input");
    expect(hero).toHaveTextContent("Belum ada foto");
    expect(within(hero).queryByRole("button")).not.toBeInTheDocument();
    expect(within(card()).getByRole("button", { name: "Tambah Foto" })).toBeInTheDocument();
  });

  it("says there is no consent and offers no button without it", () => {
    setup({ list: [], bolehFoto: false });
    const hero = screen.getByTestId("hero-foto");
    expect(hero).toHaveTextContent("Belum ada izin foto");
    expect(within(hero).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("GaleriCard (Revisi 1 §6.4)", () => {
  it("counts the photos and lists thumbnails newest first, marking visit photos", () => {
    setup({ list: [foto(3, "2026-11-12"), foto(2), foto(1)] });
    expect(card()).toHaveTextContent("3/9");
    const tiles = within(card()).getAllByRole("button", { name: /^Buka foto/ });
    expect(tiles.map((t) => t.getAttribute("aria-label"))).toEqual([
      "Buka foto 3 Nov 2026, dari kunjungan",
      "Buka foto 2 Nov 2026",
      "Buka foto 1 Nov 2026",
    ]);
    expect(tiles[0].querySelector("img")).toHaveAttribute("src", "https://x/3t");
    expect(tiles[0].querySelector("img")).toHaveClass("aspect-square", "rounded-lg", "object-cover");
    expect(within(card()).getByRole("button", { name: "Tambah" })).toHaveClass("border-dashed");
  });

  it("moves 'Tambah' to the title when the gallery is full", () => {
    setup({ list: fotos(9) });
    expect(card()).toHaveTextContent("9/9");
    expect(within(card()).getAllByRole("button", { name: /^Buka foto/ })).toHaveLength(9);
    const tambah = within(card()).getByRole("button", { name: "Tambah" });
    expect(tambah).not.toHaveClass("border-dashed");
  });

  it("offers a first photo, or explains there is no consent", () => {
    setup({ list: [] });
    expect(card()).toHaveTextContent("Belum ada foto");
    expect(within(card()).getByRole("button", { name: "Tambah Foto" })).toBeInTheDocument();
  });

  it("shows no add button without consent", () => {
    setup({ list: [], bolehFoto: false });
    expect(card()).toHaveTextContent("Belum ada izin foto");
    expect(within(card()).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("adding a photo (Revisi 1 §6.1, §6.2)", () => {
  it("offers the camera and the phone gallery, then uploads the processed photo dated today", async () => {
    const { user, actions } = setup();
    await user.click(within(card()).getByRole("button", { name: "Tambah" }));
    const sheet = screen.getByRole("dialog", { name: "Tambah foto" });
    expect(within(sheet).getByLabelText("Ambil Foto")).toHaveAttribute("capture", "environment");
    const galeri = within(sheet).getByLabelText("Pilih dari Galeri");
    expect(galeri).not.toHaveAttribute("capture");
    await user.upload(galeri, new File(["x"], "foto.jpg", { type: "image/jpeg" }));
    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(uploadFoto).toHaveBeenCalledWith(actions, LANSIA, OLAHAN, TODAY);
    expect(screen.queryByRole("dialog", { name: "Tambah foto" })).not.toBeInTheDocument();
  });

  it("warns before the oldest photo is pushed out of a full gallery", async () => {
    const { user } = setup({ list: fotos(9) });
    await user.click(within(card()).getByRole("button", { name: "Tambah" }));
    const warning = screen.getByRole("dialog", { name: "Galeri sudah penuh" });
    expect(warning).toHaveTextContent("Galeri sudah penuh (9 foto). Foto tanggal 1 Nov 2026 akan dihapus otomatis.");
    await user.click(within(warning).getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(within(card()).getByRole("button", { name: "Tambah" }));
    await user.click(screen.getByRole("button", { name: "Lanjutkan" }));
    expect(screen.getByRole("dialog", { name: "Tambah foto" })).toBeInTheDocument();
  });

  it("starts from the Foto card when there is no photo yet, and can be cancelled", async () => {
    const { user } = setup({ list: [] });
    await user.click(within(card()).getByRole("button", { name: "Tambah Foto" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("explains a photo that cannot be processed or uploaded", async () => {
    const { user } = setup();
    await user.click(within(card()).getByRole("button", { name: "Tambah" }));
    await user.upload(screen.getByLabelText("Pilih dari Galeri"), new File(["x"], "rusak.heic", { type: "image/heic" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Format foto tidak didukung. Coba foto lain.");

    vi.mocked(uploadFoto).mockResolvedValueOnce("Foto gagal diunggah.");
    await user.upload(screen.getByLabelText("Ambil Foto"), new File(["x"], "foto.jpg", { type: "image/jpeg" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Foto gagal diunggah."));
    expect(refresh).not.toHaveBeenCalled();

    vi.mocked(uploadFoto).mockRejectedValueOnce(new Error("offline"));
    await user.upload(screen.getByLabelText("Ambil Foto"), new File(["x"], "foto.jpg", { type: "image/jpeg" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Foto gagal diunggah."));
  });

  it("ignores a closed file picker", async () => {
    const { user } = setup();
    await user.click(within(card()).getByRole("button", { name: "Tambah" }));
    fireEvent.change(screen.getByLabelText("Ambil Foto"), { target: { files: [] } });
    expect(uploadFoto).not.toHaveBeenCalled();
  });
});

describe("photo viewer (Revisi 1 §6.4)", () => {
  const open = async (user: ReturnType<typeof userEvent.setup>, label: RegExp) =>
    user.click(within(card()).getByRole("button", { name: label }));

  it("shows the main photo, its position and date, and loads only it and its neighbours", async () => {
    const { user, actions } = setup({ list: [foto(3), foto(2, "2026-11-12"), foto(1)] });
    await open(user, /2 Nov 2026/);
    expect(viewer()).toHaveAccessibleName("Foto 2 / 3");
    expect(viewer()).toHaveTextContent("2 Nov 2026");
    expect(viewer()).toHaveTextContent("Dari kunjungan 12 Nov 2026");
    expect(await within(viewer()).findByRole("img", { name: "Foto Siti Aminah, 2 Nov 2026" })).toHaveAttribute(
      "src",
      "https://x/utama/2",
    );
    // Photo 3 is the newest: its main photo came with the page (hero).
    expect(vi.mocked(actions.utama).mock.calls.map(([id]) => id.slice(-1)).sort()).toEqual(["1", "2"]);
  });

  it("uses the hero URL for the newest photo instead of asking again", async () => {
    const { user, actions } = setup();
    await open(user, /2 Nov 2026/);
    expect(within(viewer()).getByRole("img")).toHaveAttribute("src", "https://x/hero");
    await waitFor(() => expect(actions.utama).toHaveBeenCalledTimes(1));
  });

  it("moves with the arrows and by swiping, stopping at both ends", async () => {
    const { user } = setup({ list: fotos(3) });
    await open(user, /3 Nov 2026/);
    const prev = screen.getByRole("button", { name: "Foto sebelumnya" });
    const next = screen.getByRole("button", { name: "Foto berikutnya" });
    expect(prev).toBeDisabled();
    await user.click(next);
    expect(viewer()).toHaveAccessibleName("Foto 2 / 3");
    const stage = screen.getByTestId("viewer-stage");
    fireEvent.touchStart(stage, { touches: [{ clientX: 300 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 100 }] });
    expect(viewer()).toHaveAccessibleName("Foto 3 / 3");
    expect(next).toBeDisabled();
    // Swiping past the last photo does nothing.
    fireEvent.touchStart(stage, { touches: [{ clientX: 300 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 100 }] });
    expect(viewer()).toHaveAccessibleName("Foto 3 / 3");
    fireEvent.touchStart(stage, { touches: [{ clientX: 100 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 300 }] });
    expect(viewer()).toHaveAccessibleName("Foto 2 / 3");
    // A tap is not a swipe.
    fireEvent.touchStart(stage, { touches: [{ clientX: 100 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 110 }] });
    expect(viewer()).toHaveAccessibleName("Foto 2 / 3");
    await user.click(prev);
    expect(viewer()).toHaveAccessibleName("Foto 1 / 3");
  });

  it("closes with ×, Escape or the phone's Back button, not leaving the page", async () => {
    const push = vi.spyOn(history, "pushState");
    const back = vi.spyOn(history, "back").mockImplementation(() => window.dispatchEvent(new PopStateEvent("popstate")));
    const { user } = setup();

    await open(user, /2 Nov 2026/);
    expect(push).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(back).toHaveBeenCalledOnce();

    await open(user, /2 Nov 2026/);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await open(user, /2 Nov 2026/);
    act(() => window.dispatchEvent(new PopStateEvent("popstate")));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    push.mockRestore();
    back.mockRestore();
  });

  it("deletes a photo after confirmation and shows the next one", async () => {
    const { user, actions } = setup({ list: fotos(3) });
    await open(user, /2 Nov 2026/);
    await user.click(screen.getByRole("button", { name: "Hapus" }));
    const confirm = screen.getByRole("alertdialog", { name: "Hapus foto ini?" });
    expect(confirm).toHaveTextContent("Foto 2 Nov 2026 akan dihapus permanen.");
    await user.click(within(confirm).getByRole("button", { name: "Batal" }));
    expect(actions.hapus).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Hapus" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(viewer()).toHaveAccessibleName("Foto 2 / 2"));
    expect(actions.hapus).toHaveBeenCalledWith(foto(2).id);
    expect(viewer()).toHaveTextContent("1 Nov 2026");
    expect(refresh).toHaveBeenCalledOnce();
    expect(card()).toHaveTextContent("2/9");
  });

  it("steps back after deleting the last photo, and closes when none is left", async () => {
    // Like a browser, Back arrives a moment later.
    const back = vi
      .spyOn(history, "back")
      .mockImplementation(() => void setTimeout(() => window.dispatchEvent(new PopStateEvent("popstate"))));
    const { user } = setup({ list: fotos(2) });
    await open(user, /1 Nov 2026/);
    await user.click(screen.getByRole("button", { name: "Hapus" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(viewer()).toHaveAccessibleName("Foto 1 / 1"));
    await user.click(screen.getByRole("button", { name: "Hapus" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByTestId("hero-foto")).toHaveTextContent("Belum ada foto");
    back.mockRestore();
  });

  it("explains a failed delete and keeps the photo", async () => {
    const { user, actions } = setup();
    vi.mocked(actions.hapus).mockResolvedValueOnce({ ok: false, error: "Foto tidak ditemukan." });
    await open(user, /2 Nov 2026/);
    await user.click(screen.getByRole("button", { name: "Hapus" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Hapus" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Foto tidak ditemukan.");
    expect(viewer()).toHaveAccessibleName("Foto 1 / 2");

    vi.mocked(actions.hapus).mockRejectedValueOnce(new Error("offline"));
    await user.click(screen.getByRole("button", { name: "Hapus" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Hapus" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Foto tidak dapat dihapus."));
  });

  it("shows a placeholder while the main photo has no URL", async () => {
    const { user, actions } = setup({ list: fotos(2) });
    vi.mocked(actions.utama).mockResolvedValue(null);
    await open(user, /1 Nov 2026/);
    expect(within(viewer()).queryByRole("img")).not.toBeInTheDocument();
    expect(viewer()).toHaveTextContent("Memuat foto…");
  });
});
