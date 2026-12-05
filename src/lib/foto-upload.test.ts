import { describe, expect, it, vi } from "vitest";
import { uploadFoto, type FotoActions } from "./foto-upload";

const ID = "b0000000-0000-4000-8000-000000000001";
const PATH = `${ID}/c0000000-0000-4000-8000-000000000001.jpg`;
const URL_UTAMA = "http://127.0.0.1:54321/storage/v1/upload/sign/x?token=t";
const URL_THUMB = "http://127.0.0.1:54321/storage/v1/upload/sign/x_t?token=t";
const foto = {
  utama: new Blob(["jpeg"], { type: "image/jpeg" }),
  thumb: new Blob(["t"], { type: "image/jpeg" }),
};
const HEADERS = { "content-type": "image/jpeg", "x-upsert": "false" };

function setup(overrides: Partial<FotoActions> = {}, put = vi.fn(async () => new Response(null, { status: 200 }))) {
  const actions: FotoActions = {
    minta: vi.fn(async () => ({ ok: true as const, path: PATH, signedUrl: URL_UTAMA, thumbSignedUrl: URL_THUMB })),
    simpan: vi.fn(async () => ({ ok: true as const })),
    ...overrides,
  };
  return { actions, put };
}

describe("uploadFoto (browser -> two signed upload URLs -> server records it)", () => {
  it("uploads the photo and its thumbnail, then records the path", async () => {
    const { actions, put } = setup();
    await expect(uploadFoto(actions, ID, foto, "2026-12-02", put)).resolves.toBeNull();
    expect(actions.minta).toHaveBeenCalledWith(ID);
    expect(put).toHaveBeenNthCalledWith(1, URL_UTAMA, { method: "PUT", body: foto.utama, headers: HEADERS });
    expect(put).toHaveBeenNthCalledWith(2, URL_THUMB, { method: "PUT", body: foto.thumb, headers: HEADERS });
    expect(actions.simpan).toHaveBeenCalledWith(ID, PATH, "2026-12-02");
  });

  it("passes on the server's refusal", async () => {
    const { actions, put } = setup({
      minta: vi.fn(async () => ({ ok: false as const, error: "Foto hanya boleh diunggah bila lansia setuju difoto" })),
    });
    await expect(uploadFoto(actions, ID, foto, "2026-12-02", put)).resolves.toBe(
      "Foto hanya boleh diunggah bila lansia setuju difoto",
    );
    expect(put).not.toHaveBeenCalled();
  });

  it.each([
    ["the photo", 1],
    ["the thumbnail", 2],
  ])("reports a failed upload of %s and does not record it", async (_, failing) => {
    let n = 0;
    const put = vi.fn(async () => new Response(null, { status: ++n === failing ? 413 : 200 }));
    const { actions } = setup({}, put);
    await expect(uploadFoto(actions, ID, foto, "2026-12-02", put)).resolves.toBe("Foto gagal diunggah.");
    expect(put).toHaveBeenCalledTimes(failing);
    expect(actions.simpan).not.toHaveBeenCalled();
  });

  it("reports a network error", async () => {
    const { actions } = setup();
    const put = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(uploadFoto(actions, ID, foto, "2026-12-02", put)).resolves.toBe("Foto gagal diunggah.");
  });

  it("passes on a refusal when recording", async () => {
    const { actions, put } = setup({ simpan: vi.fn(async () => ({ ok: false as const, error: "Isi tanggal foto" })) });
    await expect(uploadFoto(actions, ID, foto, "", put)).resolves.toBe("Isi tanggal foto");
  });

  it("uses the global fetch by default", async () => {
    const { actions } = setup();
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    await expect(uploadFoto(actions, ID, foto, "2026-12-02")).resolves.toBeNull();
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});
