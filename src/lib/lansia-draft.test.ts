import { describe, expect, it } from "vitest";
import { lansiaDetail } from "@/test/fixtures";
import { draftFromDetail } from "./lansia-draft";
import { lansiaSchema } from "./lansia-schema";

describe("draftFromDetail (edit form starts from the stored profile)", () => {
  it("turns nulls into empty inputs and keeps stored values", () => {
    const draft = draftFromDetail(lansiaDetail());
    expect(draft.nama_lengkap).toBe("Siti Aminah");
    expect(draft.tinggal_bersama).toBe("");
    expect(draft.ket_pendampingan).toBe("");
    expect(draft.alat_bantu).toEqual(["kursi_roda", "kacamata"]);
    expect(draft.pic_relawan_id).toBe("a0000000-0000-4000-8000-000000000001");
    expect(draft.tanggal_foto).toBe("");
    expect(draft.setuju_didata).toBe(true);
  });

  it("puts contacts in their slots by urutan, whatever the order", () => {
    const [k1, k2] = lansiaDetail().kontak;
    const draft = draftFromDetail(lansiaDetail({ kontak: [k2, k1] }));
    expect(draft.kontak_1).toEqual({ nama: "Agus Setiawan", hubungan: "anak", no_hp: "080022220001", terverifikasi: true });
    expect(draft.kontak_2.nama).toBe("Lina Marlina");
  });

  it("leaves contact 2 blank when there is none", () => {
    const draft = draftFromDetail(lansiaDetail({ kontak: [lansiaDetail().kontak[0]] }));
    expect(draft.kontak_2).toEqual({ nama: "", hubungan: "", no_hp: "", terverifikasi: false });
  });

  it("leaves contact 1 blank for a profile without contacts (corner case)", () => {
    expect(draftFromDetail(lansiaDetail({ kontak: [] })).kontak_1.nama).toBe("");
  });

  it("does not carry system columns into the draft", () => {
    const draft = draftFromDetail(lansiaDetail({ foto_path: "x/y.jpg" }));
    for (const key of ["id", "kode", "rw", "usia", "foto_path", "created_at", "updated_at", "kontak", "picNama"]) {
      expect(draft).not.toHaveProperty(key);
    }
  });

  it("round-trips: an unchanged complete profile passes validation", () => {
    const detail = lansiaDetail({ ket_pendampingan: "Antar kontrol ke Puskesmas" });
    expect(lansiaSchema("2026-12-02").safeParse(draftFromDetail(detail)).success).toBe(true);
  });

  it("asks for what older records are missing (a checked need without a note)", () => {
    const result = lansiaSchema("2026-12-02").safeParse(draftFromDetail(lansiaDetail()));
    expect(result.error?.issues.map((i) => i.path.join("."))).toEqual(["ket_pendampingan"]);
  });
});
