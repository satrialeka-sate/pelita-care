// @vitest-environment node
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("web app manifest (PWA)", () => {
  const m = manifest();

  it("installs as a standalone app opening on Beranda", () => {
    expect(m.name).toBe("Pelita Care");
    expect(m.short_name).toBe("Pelita Care");
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.lang).toBe("id");
    expect(m.theme_color).toBe("#F3F3FD");
    expect(m.background_color).toBe("#F3F3FD");
  });

  it("ships 192 and 512 icons plus a maskable icon that exist in public/", () => {
    const icons = m.icons ?? [];
    expect(icons.map((i) => i.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
    expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
    for (const icon of icons) {
      expect(icon.type).toBe("image/png");
      expect(icon.src.startsWith("/brand/")).toBe(true);
      expect(existsSync(join(process.cwd(), "public", icon.src))).toBe(true);
    }
  });
});
