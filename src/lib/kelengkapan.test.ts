// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cekKelengkapan, ISIAN_LENGKAP, kelengkapanDraft, type KelengkapanData } from "./kelengkapan";
import { emptyDraft } from "./lansia-schema";

const lengkap: KelengkapanData = {
  jenis_kelamin: "P",
  tanggal_lahir: "1945-01-01",
  agama: "islam",
  alamat: "Jl. Cempaka Putih Barat No. 1",
  rt: "03",
  status_tinggal: "sendiri",
  tingkat_kondisi: "sedang",
  prioritas: "P3",
  alasan_prioritas: "Kondisi sedang, pantau rutin",
  ada_kontak_1: true,
};

// Revisi 1 §5.2: the nine fields that used to be required, plus Agama (#119).
describe("ISIAN_LENGKAP", () => {
  it("lists the ten fields with their label and form step, in form order", () => {
    expect(ISIAN_LENGKAP.map(({ label, langkah }) => [label, langkah])).toEqual([
      ["Jenis kelamin", 1],
      ["Tanggal lahir", 1],
      ["Agama", 1],
      ["Alamat lengkap", 2],
      ["RT", 2],
      ["Status tinggal", 2],
      ["Kontak darurat 1", 3],
      ["Tingkat kondisi", 4],
      ["Prioritas", 7],
      ["Alasan prioritas", 7],
    ]);
  });
});

describe("cekKelengkapan", () => {
  it("is complete when all ten fields are filled", () => {
    expect(cekKelengkapan(lengkap)).toEqual({ lengkap: true, kurang: [] });
  });

  it("lists every empty field with the step to fill it in", () => {
    const result = cekKelengkapan({
      ...lengkap,
      alamat: "   ",
      rt: null,
      tingkat_kondisi: "",
      prioritas: undefined,
      alasan_prioritas: null,
      ada_kontak_1: false,
    });
    expect(result.lengkap).toBe(false);
    expect(result.kurang).toEqual([
      { label: "Alamat lengkap", langkah: 2 },
      { label: "RT", langkah: 2 },
      { label: "Kontak darurat 1", langkah: 3 },
      { label: "Tingkat kondisi", langkah: 4 },
      { label: "Prioritas", langkah: 7 },
      { label: "Alasan prioritas", langkah: 7 },
    ]);
  });

  it("treats a lansia with only a name as missing all ten", () => {
    expect(cekKelengkapan({ ada_kontak_1: false }).kurang).toHaveLength(10);
  });
});

// The same rule lives in SQL (v_lansia.data_lengkap). Fails when one side
// changes without the other.
describe("parity with v_lansia.data_lengkap", () => {
  const dir = join(process.cwd(), "supabase", "migrations");
  const latest = readdirSync(dir)
    .sort()
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .filter((sql) => sql.includes("as data_lengkap"))
    .at(-1)!;
  const expression = latest.slice(latest.indexOf("as usia,"), latest.indexOf("as data_lengkap"));

  it("checks the same lansia columns", () => {
    const columns = [...expression.matchAll(/\bl\.(\w+)\b/g)].map((m) => m[1]).filter((c) => c !== "id");
    const tsColumns = ISIAN_LENGKAP.map((i) => i.key).filter((k) => k !== "ada_kontak_1");
    expect([...new Set(columns)].sort()).toEqual([...tsColumns].sort());
  });

  it("requires emergency contact 1 on both sides", () => {
    expect(expression).toMatch(/kontak_darurat k where k\.lansia_id = l\.id and k\.urutan = 1/);
    expect(ISIAN_LENGKAP.some((i) => i.key === "ada_kontak_1")).toBe(true);
  });
});

describe("kelengkapanDraft (form, before saving)", () => {
  const draft = { ...emptyDraft("2026-12-02"), nama_lengkap: "Mbah Darmi", rt: "04" };

  it("reads the draft: blank strings and a blank contact 1 are empty", () => {
    const { kurang } = kelengkapanDraft(draft);
    expect(kurang.map((k) => k.label)).not.toContain("RT");
    expect(kurang.map((k) => k.label)).toContain("Kontak darurat 1");
    expect(kurang).toHaveLength(8);
  });

  it("counts contact 1 once anything is typed in it", () => {
    const k1 = { nama: "Rina", hubungan: "", no_hp: "", terverifikasi: false };
    expect(kelengkapanDraft({ ...draft, kontak_1: k1 }).kurang.map((k) => k.label)).not.toContain("Kontak darurat 1");
  });
});
