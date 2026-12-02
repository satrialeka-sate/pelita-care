import { describe, expect, it } from "vitest";
import { checkFoto, FOTO_ACCEPT, FOTO_MAX_BYTES, fotoExt } from "./foto-rules";

describe("foto rules (PRD 8.10, bucket foto-lansia: 5 MB, JPG/PNG/WebP)", () => {
  it("matches the bucket limits", () => {
    expect(FOTO_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(FOTO_ACCEPT).toBe("image/jpeg,image/png,image/webp");
  });

  it.each([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ])("%s -> .%s", (type, ext) => {
    expect(fotoExt(type)).toBe(ext);
    expect(checkFoto({ type, size: 1000 })).toBeNull();
  });

  it("has no extension for other types", () => {
    expect(fotoExt("image/gif")).toBeNull();
  });

  it.each(["image/gif", "image/svg+xml", "application/pdf", ""])("refuses %j", (type) => {
    expect(checkFoto({ type, size: 1000 })).toBe("Foto harus berformat JPG, PNG, atau WebP");
  });

  it("accepts exactly 5 MB and refuses one byte more (boundary)", () => {
    expect(checkFoto({ type: "image/jpeg", size: FOTO_MAX_BYTES })).toBeNull();
    expect(checkFoto({ type: "image/jpeg", size: FOTO_MAX_BYTES + 1 })).toBe("Ukuran foto maksimal 5 MB");
  });

  it("refuses an empty file", () => {
    expect(checkFoto({ type: "image/jpeg", size: 0 })).toBe("File foto kosong");
  });
});
