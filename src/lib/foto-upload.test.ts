import { describe, expect, it, vi } from "vitest";
import { uploadFoto, type FotoActions } from "./foto-upload";

const ID = "b0000000-0000-4000-8000-000000000001";
const PATH = `${ID}/c0000000-0000-4000-8000-000000000001.jpg`;
const file = new File(["jpeg-bytes"], "foto.jpg", { type: "image/jpeg" });

function setup(overrides: Partial<FotoActions> = {}, put = vi.fn(async () => new Response(null, { status: 200 }))) {
  const actions: FotoActions = {
    minta: vi.fn(async () => ({ ok: true as const, path: PATH, signedUrl: "http://127.0.0.1:54321/storage/v1/upload/sign/x?token=t" })),
    simpan: vi.fn(async () => ({ ok: true as const })),
    ...overrides,
  };
  return { actions, put };
}

describe("uploadFoto (browser -> signed upload URL -> server records it)", () => {
  it("asks for a URL, uploads the file there, then records the path", async () => {
    const { actions, put } = setup();
    await expect(uploadFoto(actions, ID, file, "2026-12-02", put)).resolves.toBeNull();
    expect(actions.minta).toHaveBeenCalledWith(ID, "image/jpeg");
    expect(put).toHaveBeenCalledWith("http://127.0.0.1:54321/storage/v1/upload/sign/x?token=t", {
      method: "PUT",
      body: file,
      headers: { "content-type": "image/jpeg", "x-upsert": "false" },
    });
    expect(actions.simpan).toHaveBeenCalledWith(ID, PATH, "2026-12-02");
  });

  it("checks the file before asking the server", async () => {
    const { actions, put } = setup();
    const gif = new File(["x"], "a.gif", { type: "image/gif" });
    await expect(uploadFoto(actions, ID, gif, "2026-12-02", put)).resolves.toBe("Foto harus berformat JPG, PNG, atau WebP");
    expect(actions.minta).not.toHaveBeenCalled();
  });

  it("passes on the server's refusal", async () => {
    const { actions, put } = setup({
      minta: vi.fn(async () => ({ ok: false as const, error: "Foto hanya boleh diunggah bila lansia setuju difoto" })),
    });
    await expect(uploadFoto(actions, ID, file, "2026-12-02", put)).resolves.toBe(
      "Foto hanya boleh diunggah bila lansia setuju difoto",
    );
    expect(put).not.toHaveBeenCalled();
  });

  it("reports a failed upload and does not record it", async () => {
    const { actions, put } = setup({}, vi.fn(async () => new Response(null, { status: 413 })));
    await expect(uploadFoto(actions, ID, file, "2026-12-02", put)).resolves.toBe("Foto gagal diunggah.");
    expect(actions.simpan).not.toHaveBeenCalled();
  });

  it("reports a network error", async () => {
    const { actions } = setup();
    const put = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(uploadFoto(actions, ID, file, "2026-12-02", put)).resolves.toBe("Foto gagal diunggah.");
  });

  it("passes on a refusal when recording", async () => {
    const { actions, put } = setup({ simpan: vi.fn(async () => ({ ok: false as const, error: "Isi tanggal foto" })) });
    await expect(uploadFoto(actions, ID, file, "", put)).resolves.toBe("Isi tanggal foto");
  });

  it("uses the global fetch by default", async () => {
    const { actions } = setup();
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    await expect(uploadFoto(actions, ID, file, "2026-12-02")).resolves.toBeNull();
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});
