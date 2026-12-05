import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FOTO_TIDAK_DIDUKUNG, olahFoto } from "./foto-olah";

type Drawn = { width: number; height: number; quality: number; type: string; draw: unknown[]; fill: string };

let drawn: Drawn[];
let blobSize: (d: Drawn) => number;
let contextNull: boolean;
let blobNull: boolean;
const bitmap = (width: number, height: number) => ({ width, height, close: vi.fn() });
let decode: ReturnType<typeof vi.fn>;

beforeEach(() => {
  drawn = [];
  blobSize = () => 100;
  contextNull = false;
  blobNull = false;
  decode = vi.fn(async () => bitmap(4000, 3000));
  vi.stubGlobal("createImageBitmap", decode);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    if (contextNull) return null;
    const canvas = this;
    const ctx = {
      fillStyle: "",
      fillRect: vi.fn(),
      drawImage: (...args: unknown[]) => {
        (canvas as unknown as { _draw: unknown[] })._draw = args.slice(1);
        (canvas as unknown as { _fill: string })._fill = ctx.fillStyle;
      },
    };
    return ctx as unknown as CanvasRenderingContext2D;
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
    this: HTMLCanvasElement,
    done: BlobCallback,
    type?: string,
    quality?: number,
  ) {
    const self = this as unknown as { _draw: unknown[]; _fill: string };
    const d = { width: this.width, height: this.height, quality: quality!, type: type!, draw: self._draw, fill: self._fill };
    drawn.push(d);
    done(blobNull ? null : new Blob([new Uint8Array(blobSize(d))], { type }));
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const photo = (size = 1000, type = "image/jpeg") => new File([new Uint8Array(size)], "IMG_0001.jpg", { type });

describe("olahFoto (Revisi 1 §6.2: resize in the browser, no EXIF)", () => {
  it("decodes with the EXIF orientation applied", async () => {
    const file = photo();
    await olahFoto(file);
    expect(decode).toHaveBeenCalledWith(file, { imageOrientation: "from-image" });
  });

  it("re-encodes the main photo as JPEG 0.8 with the longest side at most 1280 px", async () => {
    const result = await olahFoto(photo());
    expect(result.ok).toBe(true);
    expect(drawn[0]).toMatchObject({ width: 1280, height: 960, quality: 0.8, type: "image/jpeg" });
    expect(drawn[0].draw).toEqual([0, 0, 4000, 3000, 0, 0, 1280, 960]);
    // Canvas output carries no metadata: the re-encoded blob is what gets uploaded.
    if (result.ok) expect(result.foto.utama.type).toBe("image/jpeg");
  });

  it("crops a 256 px square thumbnail from the centre, JPEG 0.75", async () => {
    await olahFoto(photo());
    expect(drawn[1]).toMatchObject({ width: 256, height: 256, quality: 0.75, type: "image/jpeg" });
    expect(drawn[1].draw).toEqual([500, 0, 3000, 3000, 0, 0, 256, 256]);
  });

  it("handles portrait photos", async () => {
    decode.mockResolvedValueOnce(bitmap(3000, 4000));
    await olahFoto(photo());
    expect(drawn[0]).toMatchObject({ width: 960, height: 1280 });
    expect(drawn[1].draw).toEqual([0, 500, 3000, 3000, 0, 0, 256, 256]);
  });

  it("never enlarges a small photo", async () => {
    decode.mockResolvedValueOnce(bitmap(200, 100));
    await olahFoto(photo());
    expect(drawn[0]).toMatchObject({ width: 200, height: 100 });
    expect(drawn[1]).toMatchObject({ width: 100, height: 100 });
  });

  it("paints a white background so transparent images do not turn black", async () => {
    await olahFoto(photo(1000, "image/png"));
    expect(drawn.map((d) => d.fill)).toEqual(["#fff", "#fff"]);
  });

  it("releases the decoded bitmap", async () => {
    const b = bitmap(10, 10);
    decode.mockResolvedValueOnce(b);
    await olahFoto(photo());
    expect(b.close).toHaveBeenCalledOnce();
  });

  it("accepts camera photos up to 20 MB before processing", async () => {
    await expect(olahFoto(photo(20 * 1024 * 1024))).resolves.toMatchObject({ ok: true });
  });

  it.each([
    ["an empty file", 0, "File foto kosong"],
    ["a file over 20 MB", 20 * 1024 * 1024 + 1, "Ukuran foto maksimal 20 MB"],
  ])("refuses %s without decoding it", async (_, size, error) => {
    await expect(olahFoto(photo(size))).resolves.toEqual({ ok: false, error });
    expect(decode).not.toHaveBeenCalled();
  });

  it("refuses a format the browser cannot read", async () => {
    decode.mockRejectedValueOnce(new DOMException("bad", "InvalidStateError"));
    await expect(olahFoto(photo(1000, "image/heic"))).resolves.toEqual({ ok: false, error: FOTO_TIDAK_DIDUKUNG });
    expect(FOTO_TIDAK_DIDUKUNG).toBe("Format foto tidak didukung. Coba foto lain.");
  });

  it.each([
    ["no 2D canvas", () => (contextNull = true)],
    ["no encoded blob", () => (blobNull = true)],
  ])("refuses when there is %s", async (_, arrange) => {
    arrange();
    const b = bitmap(10, 10);
    decode.mockResolvedValueOnce(b);
    await expect(olahFoto(photo())).resolves.toEqual({ ok: false, error: FOTO_TIDAK_DIDUKUNG });
    expect(b.close).toHaveBeenCalledOnce();
  });

  it("refuses a result over 5 MB", async () => {
    blobSize = (d) => (d.width === 1280 ? 5 * 1024 * 1024 + 1 : 100);
    await expect(olahFoto(photo())).resolves.toEqual({ ok: false, error: "Ukuran foto maksimal 5 MB" });
  });
});
