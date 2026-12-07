import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { draftKey } from "@/lib/form-storage";
import type { FotoActions } from "@/lib/foto-upload";
import { emptyDraft, type LansiaDraft } from "@/lib/lansia-schema";
import { LansiaForm, type LansiaFormProps } from "./lansia-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// Canvas does not exist in jsdom; foto-olah has its own tests.
vi.mock("@/lib/foto-olah", () => ({
  olahFoto: async () => ({ ok: true, foto: { utama: new Blob(["u"]), thumb: new Blob(["t"]) } }),
}));

const TODAY = "2026-12-02";
const ID = "b0000000-0000-4000-8000-000000000001";

/** Every step valid; tingkat kondisi sedang + living alone -> suggestion P2. */
function validDraft(overrides: Partial<LansiaDraft> = {}): LansiaDraft {
  return {
    ...emptyDraft(TODAY),
    nama_lengkap: "Siti Aminah",
    jenis_kelamin: "P",
    tanggal_lahir: "1948-03-14",
    agama: "islam",
    alamat: "Jl. Cempaka Putih Barat XIV No. 21",
    rt: "05",
    status_tinggal: "sendiri",
    kontak_1: { nama: "Rina", hubungan: "Anak", no_hp: "081312342210", terverifikasi: true },
    tingkat_kondisi: "sedang",
    alasan_prioritas: "Kondisi sedang dan tinggal sendiri",
    setuju_didata: true,
    ...overrides,
  };
}

const FOTO_PATH = `${ID}/c0000000-0000-4000-8000-000000000001.jpg`;

function setup(props: Partial<LansiaFormProps> = {}) {
  const action = vi.fn<LansiaFormProps["action"]>().mockResolvedValue({ ok: true, id: ID, kode: "PC-RW03-0009" });
  const fotoActions = {
    minta: vi.fn<FotoActions["minta"]>().mockResolvedValue({ ok: true, path: FOTO_PATH, signedUrl: "https://x/upload", thumbSignedUrl: "https://x/upload-t" }),
    simpan: vi.fn<FotoActions["simpan"]>().mockResolvedValue({ ok: true }),
  };
  render(
    <LansiaForm
      today={TODAY}
      initialDraft={emptyDraft(TODAY)}
      relawan={[]}
      cancelHref="/database/lansia"
      action={action}
      fotoActions={fotoActions}
      {...props}
    />,
  );
  return { action, fotoActions };
}

const jpeg = () => new File([new Uint8Array(2000)], "foto.jpg", { type: "image/jpeg" });
const pickFoto = () => userEvent.upload(screen.getByLabelText("Galeri"), jpeg());
const FOTO_GAGAL = "Data tersimpan, tapi foto gagal diunggah. Coba lagi dari Detail Lansia.";

describe("LansiaForm photo upload (Revisi 1 §6.5: step 1, uploaded after saving)", () => {
  beforeEach(() => {
    sessionStorage.clear();
    push.mockClear();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
  });

  it("uploads the chosen photo after the data is saved, then confirms", async () => {
    const put = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    const { action, fotoActions } = setup({ initialDraft: validDraft({ setuju_difoto: true }) });
    await pickFoto();
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/database/lansia/${ID}/tersimpan`));
    expect(action).toHaveBeenCalledOnce();
    expect(fotoActions.minta).toHaveBeenCalledWith(ID);
    expect(put).toHaveBeenCalledWith("https://x/upload", expect.objectContaining({ method: "PUT" }));
    expect(fotoActions.simpan).toHaveBeenCalledWith(ID, FOTO_PATH, TODAY);
    put.mockRestore();
  });

  it("does not upload anything without a chosen photo", async () => {
    const { fotoActions } = setup({ initialDraft: validDraft({ setuju_difoto: true }) });
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(fotoActions.minta).not.toHaveBeenCalled();
  });

  it("requires a photo date once a photo is chosen", async () => {
    const { action } = setup({ initialDraft: validDraft({ setuju_difoto: true }) });
    await pickFoto();
    await userEvent.clear(screen.getByLabelText("Tanggal Foto"));
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Isi tanggal foto");
    expect(screen.getByLabelText("Tanggal Foto")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("treats a crashing photo action as a failed upload", async () => {
    const { fotoActions } = setup({ initialDraft: validDraft({ setuju_difoto: true }) });
    fotoActions.minta.mockRejectedValueOnce(new Error("network"));
    await pickFoto();
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(FOTO_GAGAL);
  });

  it("keeps the saved data when the upload fails and retries as an update", async () => {
    const { action, fotoActions } = setup({ initialDraft: validDraft({ setuju_difoto: true }) });
    fotoActions.minta.mockResolvedValueOnce({ ok: false, error: "Foto gagal diunggah." });
    await pickFoto();
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    // Shown next to the photo, on step 1.
    expect(await screen.findByRole("alert")).toHaveTextContent(FOTO_GAGAL);
    expect(screen.getByLabelText("Ganti")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();

    const put = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(action).toHaveBeenLastCalledWith(expect.anything(), ID);
    put.mockRestore();
  });
});

const next = () => userEvent.click(screen.getByRole("button", { name: "Lanjut" }));
const back = () => userEvent.click(screen.getByRole("button", { name: "Kembali" }));
const stepTitle = () => screen.getByRole("heading", { level: 2 }).textContent;

async function goToStep(step: number) {
  for (let i = 1; i < step; i++) await next();
}

describe("LansiaForm (PRD 5.5)", () => {
  beforeEach(() => {
    sessionStorage.clear();
    push.mockClear();
  });

  it("starts on step 1 with the add title, no step counter and no kode", () => {
    setup();
    expect(screen.getByRole("heading", { level: 1, name: "Tambah Data Lansia" })).toBeInTheDocument();
    expect(stepTitle()).toBe("Identitas & Status");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    expect(document.body).not.toHaveTextContent(/Langkah \d dari 8/);
    expect(document.body).not.toHaveTextContent("wajib diisi");
    expect(document.body).not.toHaveTextContent("PC-RW03");
  });

  it("leaves the form from step 1 through the cancel link", () => {
    setup();
    expect(screen.getByRole("link", { name: "Kembali" })).toHaveAttribute("href", "/database/lansia");
    expect(screen.getByRole("link", { name: "Batal" })).toHaveAttribute("href", "/database/lansia");
  });

  it("validates the step before moving on", async () => {
    setup();
    await next();
    expect(stepTitle()).toBe("Identitas & Status");
    expect(screen.getByLabelText("Nama Lengkap *")).toHaveAccessibleDescription("Nama lengkap minimal 2 huruf");
    expect(screen.getByLabelText("Nama Lengkap *")).toHaveFocus();
  });

  it("keeps focus in the field being typed in after moving to a new step (#76)", async () => {
    setup({ initialDraft: validDraft({ alamat: "" }) });
    await next();
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    const alamat = screen.getByLabelText("Alamat Lengkap");
    await userEvent.type(alamat, "Jl. Melati 5");
    expect(alamat).toHaveFocus();
    expect(alamat).toHaveValue("Jl. Melati 5");
  });

  it("keeps focus in the field being typed in after an error is shown (#76)", async () => {
    setup();
    await next();
    const nama = screen.getByLabelText("Nama Lengkap *");
    await userEvent.type(nama, "Siti Aminah");
    expect(nama).toHaveFocus();
    expect(nama).toHaveValue("Siti Aminah");
  });

  it("clears a field's error once it is edited, keeping the others", async () => {
    setup({ initialDraft: { ...emptyDraft(TODAY), nik: "123" } });
    await next();
    await userEvent.type(screen.getByLabelText("Nama Lengkap *"), "S");
    expect(screen.getByLabelText("Nama Lengkap *")).not.toHaveAccessibleDescription();
    expect(screen.getByLabelText("NIK KTP")).toHaveAccessibleDescription(/NIK harus 16 angka/);
  });

  it("moves forward and back keeping what was typed", async () => {
    setup({ initialDraft: validDraft() });
    await next();
    expect(stepTitle()).toBe("Alamat & Tempat Tinggal");
    expect(screen.getByRole("heading", { level: 2 })).toHaveFocus();
    await back();
    expect(stepTitle()).toBe("Identitas & Status");
    expect(screen.getByLabelText("Nama Lengkap *")).toHaveValue("Siti Aminah");
  });

  it("the app bar arrow also goes back one step after step 1", async () => {
    setup({ initialDraft: validDraft() });
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Langkah sebelumnya" }));
    expect(stepTitle()).toBe("Identitas & Status");
  });

  // PRD 8.5: the suggestion is the default choice, the officer can change it.
  it("preselects the suggested priority on step 7", async () => {
    setup({ initialDraft: validDraft() });
    await goToStep(7);
    expect(stepTitle()).toBe("Prioritas & Pendampingan");
    expect(screen.getByRole("radio", { name: /P2 · Tinggi/ })).toBeChecked();
  });

  it("leaves the priority empty when there is no suggestion yet", async () => {
    setup({ initialDraft: validDraft({ tingkat_kondisi: "", prioritas: "" }) });
    await goToStep(7);
    for (const radio of screen.getAllByRole("radio", { name: /^P[1-4]/ })) expect(radio).not.toBeChecked();
  });

  // Revisi 1 §5.5: links from the detail page open the step of a missing field.
  it("opens on the requested step, even over a stored step", async () => {
    sessionStorage.setItem(`pelita:lansia-form:${ID}`, JSON.stringify({ v: 1, step: 2, draft: {} }));
    setup({ id: ID, initialDraft: validDraft(), initialStep: 4 });
    await waitFor(() => expect(stepTitle()).toBe("Kesehatan"));
  });

  it("keeps a priority already chosen", async () => {
    setup({ initialDraft: validDraft({ prioritas: "P4" }) });
    await goToStep(7);
    expect(screen.getByRole("radio", { name: /P4/ })).toBeChecked();
  });

  it("saves on step 8 and opens the Data Tersimpan screen", async () => {
    const { action } = setup({ initialDraft: validDraft() });
    await goToStep(8);
    expect(screen.queryByRole("button", { name: "Lanjut" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/database/lansia/${ID}/tersimpan`));
    expect(action).toHaveBeenCalledWith(expect.objectContaining({ nama_lengkap: "Siti Aminah", prioritas: "P2" }), undefined);
    expect(sessionStorage.getItem(draftKey())).toBeNull();
  });

  it("checks step 8 before calling the server", async () => {
    const { action } = setup({ initialDraft: validDraft({ pemberi_persetujuan: "tetangga_jauh" }) });
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih dari daftar");
    expect(action).not.toHaveBeenCalled();
  });

  it("jumps to the step of a server-side error", async () => {
    const { action } = setup({ initialDraft: validDraft() });
    action.mockResolvedValueOnce({ ok: false, errors: { "kontak_1.no_hp": "Nomor HP harus diawali 08 atau +62" } });
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    await waitFor(() => expect(stepTitle()).toBe("Kontak Darurat"));
    expect(screen.getByRole("alert")).toHaveTextContent("Nomor HP harus diawali 08 atau +62");
    expect(push).not.toHaveBeenCalled();
  });

  it("shows a form-level error from the server", async () => {
    const { action } = setup({ initialDraft: validDraft() });
    action.mockResolvedValueOnce({ ok: false, errors: { form: "Data lansia tidak ditemukan." } });
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Data lansia tidak ditemukan.");
  });

  it("keeps the draft and says so when saving fails", async () => {
    const { action } = setup({ initialDraft: validDraft() });
    action.mockRejectedValueOnce(new Error("network"));
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Data belum tersimpan. Periksa koneksi lalu coba lagi.");
    expect(sessionStorage.getItem(draftKey())).not.toBeNull();
    expect(screen.getByRole("button", { name: "Simpan Data" })).toBeEnabled();
  });

  it("disables the save button while saving", async () => {
    const { action } = setup({ initialDraft: validDraft() });
    let resolve!: (v: Awaited<ReturnType<LansiaFormProps["action"]>>) => void;
    action.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(screen.getByRole("button", { name: "Menyimpan…" })).toBeDisabled();
    resolve({ ok: true, id: ID, kode: "PC-RW03-0009" });
    await waitFor(() => expect(push).toHaveBeenCalled());
  });

  // PRD 5.5: closing or reloading the page does not lose the draft.
  it("stores the draft and step, and restores them", async () => {
    setup({ initialDraft: validDraft() });
    await next();
    const stored = JSON.parse(sessionStorage.getItem(draftKey())!);
    expect(stored.step).toBe(2);
    expect(stored.draft.nama_lengkap).toBe("Siti Aminah");
  });

  it("restores a stored draft on open", async () => {
    sessionStorage.setItem(
      draftKey(),
      JSON.stringify({ v: 1, step: 2, draft: { ...emptyDraft(TODAY), alamat: "Jl. Tersimpan 1" } }),
    );
    setup();
    await waitFor(() => expect(stepTitle()).toBe("Alamat & Tempat Tinggal"));
    expect(screen.getByLabelText("Alamat Lengkap")).toHaveValue("Jl. Tersimpan 1");
  });

  it("edits an existing lansia under its own storage key", async () => {
    const { action } = setup({ id: ID, initialDraft: validDraft({ prioritas: "P3" }), cancelHref: `/database/lansia/${ID}` });
    expect(screen.getByRole("heading", { level: 1, name: "Ubah Data Lansia" })).toBeInTheDocument();
    await next();
    expect(sessionStorage.getItem(draftKey(ID))).not.toBeNull();
    await goToStep(8 - 1);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    await waitFor(() => expect(action).toHaveBeenCalledWith(expect.objectContaining({ prioritas: "P3" }), ID));
    expect(sessionStorage.getItem(draftKey(ID))).toBeNull();
  });
});

// Revisi 1 §5.4: save from any step once there is a name.
describe("Simpan Sekarang", () => {
  beforeEach(() => {
    sessionStorage.clear();
    push.mockClear();
  });

  const simpanSekarang = () => screen.getByRole("button", { name: "Simpan Sekarang" });
  const sheet = () => screen.getByRole("dialog", { name: "Data belum lengkap" });

  it("is on steps 1-7, enabled once the name is filled in", async () => {
    setup();
    expect(simpanSekarang()).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Nama Lengkap *"), "Mbah Darmi");
    expect(simpanSekarang()).toBeEnabled();
  });

  it("is not on step 8, where Simpan Data does the same", async () => {
    setup({ initialDraft: validDraft() });
    await goToStep(8);
    expect(screen.queryByRole("button", { name: "Simpan Sekarang" })).not.toBeInTheDocument();
  });

  // Revisi 1 §6.5: the photo is uploaded after a quick save too.
  it("uploads the chosen photo after saving now", async () => {
    const put = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    const { fotoActions } = setup({ initialDraft: validDraft({ setuju_difoto: true }) });
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
    await pickFoto();
    await userEvent.click(simpanSekarang());
    await userEvent.click(within(sheet()).getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/database/lansia/${ID}/tersimpan`));
    expect(fotoActions.simpan).toHaveBeenCalledWith(ID, FOTO_PATH, TODAY);
    put.mockRestore();
  });

  it("asks for confirmation listing the empty fields, with optional consent", async () => {
    const { action } = setup({ initialDraft: { ...emptyDraft(TODAY), nama_lengkap: "Mbah Darmi", rt: "04" } });
    await userEvent.click(simpanSekarang());
    expect(sheet()).toHaveTextContent("Masih ada 9 isian kosong. Data tetap bisa disimpan dan dilengkapi nanti.");
    expect(within(sheet()).getAllByRole("listitem")).toHaveLength(9);
    expect(within(sheet()).getByRole("checkbox", { name: "Lansia atau wali sudah setuju didata" })).not.toBeChecked();
    expect(action).not.toHaveBeenCalled();
  });

  it("closes with Lanjut Mengisi and Escape, keeping the step", async () => {
    setup({ initialDraft: { ...emptyDraft(TODAY), nama_lengkap: "Mbah Darmi" } });
    await userEvent.click(simpanSekarang());
    await userEvent.click(within(sheet()).getByRole("button", { name: "Lanjut Mengisi" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(simpanSekarang());
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(stepTitle()).toBe("Identitas & Status");
  });

  it("saves from the sheet, with consent when ticked there", async () => {
    const { action } = setup({ initialDraft: { ...emptyDraft(TODAY), nama_lengkap: "Mbah Darmi" } });
    await userEvent.click(simpanSekarang());
    await userEvent.click(within(sheet()).getByRole("checkbox", { name: "Lansia atau wali sudah setuju didata" }));
    await userEvent.click(within(sheet()).getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/database/lansia/${ID}/tersimpan`));
    expect(action.mock.calls[0][0]).toMatchObject({ nama_lengkap: "Mbah Darmi", setuju_didata: true });
  });

  it("hides the consent box when consent is already given", async () => {
    setup({ initialDraft: { ...emptyDraft(TODAY), nama_lengkap: "Mbah Darmi", setuju_didata: true } });
    await userEvent.click(simpanSekarang());
    expect(within(sheet()).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("saves complete data straight away", async () => {
    const { action } = setup({ initialDraft: validDraft({ prioritas: "P2" }) });
    await userEvent.click(simpanSekarang());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(action).toHaveBeenCalled());
  });

  it("still refuses wrong formats, showing the step that has them", async () => {
    const { action } = setup({ initialDraft: { ...emptyDraft(TODAY), nama_lengkap: "Mbah Darmi", alamat: "x", rt: "09" } });
    await userEvent.click(simpanSekarang());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(stepTitle()).toBe("Alamat & Tempat Tinggal");
    expect(action).not.toHaveBeenCalled();
  });

  it("Simpan Data on step 8 also asks first when data is incomplete", async () => {
    setup({ initialDraft: validDraft({ alamat: "" }) });
    await goToStep(8);
    await userEvent.click(screen.getByRole("button", { name: "Simpan Data" }));
    expect(sheet()).toHaveTextContent("Masih ada 1 isian kosong.");
  });
});
