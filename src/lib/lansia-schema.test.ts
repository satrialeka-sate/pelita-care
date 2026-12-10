import { describe, expect, it } from "vitest";
import {
  emptyDraft,
  firstErrors,
  lansiaSchema,
  parseLangkah,
  normalizePhone,
  STEP_COUNT,
  stepOfField,
  stepSchema,
  type LansiaDraft,
} from "./lansia-schema";

const TODAY = "2026-12-02";

/** A complete, valid draft (fictional data). */
function validDraft(overrides: Partial<LansiaDraft> = {}): LansiaDraft {
  return {
    ...emptyDraft(TODAY),
    nama_lengkap: "  Siti Aminah ",
    nik: "9999010101450001",
    jenis_kelamin: "P",
    tanggal_lahir: "1945-01-01",
    agama: "islam",
    alamat: "Jl. Cempaka Putih Barat No. 1",
    rt: "03",
    status_tinggal: "sendiri",
    kontak_1: { nama: "Rina", hubungan: "Anak", no_hp: "080022220001", terverifikasi: true },
    tingkat_kondisi: "berat",
    prioritas: "P1",
    alasan_prioritas: "Tinggal sendiri dan terbaring",
    setuju_didata: true,
    ...overrides,
  };
}

const errorsOf = (step: number, draft: LansiaDraft) => {
  const result = stepSchema(step, TODAY).safeParse(draft);
  return result.success ? {} : firstErrors(result.error);
};

describe("emptyDraft", () => {
  it("starts with today's date, status Aktif and nothing else filled", () => {
    const draft = emptyDraft(TODAY);
    expect(draft.tanggal_pendataan).toBe(TODAY);
    expect(draft.status).toBe("aktif");
    expect(draft.nama_lengkap).toBe("");
    expect(draft.alat_bantu).toEqual([]);
    expect(draft.butuh_pangan).toBe(false);
    expect(draft.setuju_didata).toBe(false);
    expect(draft.kontak_2).toEqual({ nama: "", hubungan: "", no_hp: "", terverifikasi: false });
  });
});

describe("normalizePhone (rule 8.12: stored as 08xx without spaces)", () => {
  it.each([
    ["0812-3456-7890", "081234567890"],
    ["+62 812 3456 7890", "081234567890"],
    [" 0800 2222 0001 ", "080022220001"],
    ["", ""],
  ])("%j -> %j", (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });
});

describe("lansiaSchema (whole form, re-checked on the server)", () => {
  it("accepts a valid draft and cleans it for the database", () => {
    const data = lansiaSchema(TODAY).parse(validDraft());
    expect(data.nama_lengkap).toBe("Siti Aminah");
    expect(data.nama_panggilan).toBeNull();
    expect(data.mobilitas).toBeNull();
    expect(data.pic_relawan_id).toBeNull();
    expect(data.kontak_1?.no_hp).toBe("080022220001");
    expect(data.kontak_2).toBeNull();
    expect(data.ket_pangan).toBeNull();
  });

  it("never accepts client-chosen system fields (kode, foto_path, id)", () => {
    const data = lansiaSchema(TODAY).parse({
      ...validDraft(),
      kode: "PC-RW03-9999",
      foto_path: "../lain/foto.jpg",
      id: "b0000000-0000-4000-8000-000000000001",
    });
    expect(data).not.toHaveProperty("kode");
    expect(data).not.toHaveProperty("foto_path");
    expect(data).not.toHaveProperty("id");
  });

  // Revisi 1 §5.1: only the full name is needed to save; §5.7: consent is not required.
  it("saves a draft holding only a name, without consent, as nulls", () => {
    const data = lansiaSchema(TODAY).parse({ ...emptyDraft(TODAY), nama_lengkap: " Mbah Darmi " });
    expect(data).toMatchObject({
      nama_lengkap: "Mbah Darmi",
      jenis_kelamin: null,
      tanggal_lahir: null,
      alamat: null,
      rt: null,
      status_tinggal: null,
      kontak_1: null,
      kontak_2: null,
      tingkat_kondisi: null,
      prioritas: null,
      alasan_prioritas: null,
      setuju_didata: false,
    });
  });

  it("still needs the full name (2-100 letters)", () => {
    const result = lansiaSchema(TODAY).safeParse({ ...emptyDraft(TODAY), nama_lengkap: " " });
    expect(firstErrors(result.error!)).toEqual({ nama_lengkap: "Nama lengkap minimal 2 huruf" });
  });

  it("keeps chosen options and the note of a checked need", () => {
    const data = lansiaSchema(TODAY).parse(
      validDraft({ mobilitas: "terbaring", butuh_pangan: true, ket_pangan: " Makan siang " }),
    );
    expect(data.mobilitas).toBe("terbaring");
    expect(data.ket_pangan).toBe("Makan siang");
  });

  it("drops the note of an unchecked need", () => {
    const data = lansiaSchema(TODAY).parse(validDraft({ butuh_sosial: false, ket_sosial: "teks lama" }));
    expect(data.ket_sosial).toBeNull();
  });

  it("rejects text longer than the limit (A03: bounded input)", () => {
    expect(lansiaSchema(TODAY).safeParse(validDraft({ alamat: "x".repeat(301) })).success).toBe(false);
    expect(lansiaSchema(TODAY).safeParse(validDraft({ catatan_terbatas: "x".repeat(1001) })).success).toBe(false);
  });
});

describe("step 1 · Identitas & Status", () => {
  it("passes with the required fields", () => {
    expect(errorsOf(1, validDraft())).toEqual({});
  });

  it("reports each problem under its own field", () => {
    expect(
      errorsOf(1, validDraft({ nama_lengkap: " S ", nik: "12345", jenis_kelamin: "X", status: "" })),
    ).toEqual({
      nama_lengkap: "Nama lengkap minimal 2 huruf",
      nik: "NIK harus 16 angka",
      jenis_kelamin: "Pilih dari daftar",
      status: "Pilih status",
    });
  });

  it("lets gender and birth date stay empty (Revisi 1 §5.1)", () => {
    expect(errorsOf(1, validDraft({ jenis_kelamin: "", tanggal_lahir: "" }))).toEqual({});
  });

  it("allows an empty NIK and ignores spaces in a typed one", () => {
    expect(errorsOf(1, validDraft({ nik: "" }))).toEqual({});
    expect(lansiaSchema(TODAY).parse(validDraft({ nik: "9999 0101 0145 0001" })).nik).toBe("9999010101450001");
  });

  it("rejects dates in the future, but accepts today (boundary)", () => {
    expect(errorsOf(1, validDraft({ tanggal_lahir: "2026-12-03" }))).toEqual({
      tanggal_lahir: "Tanggal lahir tidak boleh di masa depan",
    });
    expect(errorsOf(1, validDraft({ tanggal_pendataan: "2026-12-03" }))).toEqual({
      tanggal_pendataan: "Tanggal pendataan tidak boleh di masa depan",
    });
    expect(errorsOf(1, validDraft({ tanggal_pendataan: TODAY }))).toEqual({});
  });

  it("rejects impossible or malformed dates", () => {
    expect(errorsOf(1, validDraft({ tanggal_lahir: "1945-02-30" }))).toEqual({
      tanggal_lahir: "Tanggal tidak valid",
    });
    expect(errorsOf(1, validDraft({ tanggal_lahir: "01/01/1945" }))).toEqual({
      tanggal_lahir: "Tanggal tidak valid",
    });
    expect(errorsOf(1, validDraft({ tanggal_lahir: "1899-12-31" }))).toEqual({
      tanggal_lahir: "Tanggal tidak valid",
    });
  });

  it("rejects a value outside the option list", () => {
    expect(errorsOf(1, validDraft({ jenis_kelamin: "X" }))).toEqual({ jenis_kelamin: "Pilih dari daftar" });
  });

  // #119: Agama may be skipped for now, but only the six recognised religions.
  it("accepts an empty Agama and rejects anything outside the list", () => {
    expect(errorsOf(1, validDraft({ agama: "" }))).toEqual({});
    expect(errorsOf(1, validDraft({ agama: "kepercayaan" }))).toEqual({ agama: "Pilih dari daftar" });
  });

  it("only checks its own fields", () => {
    expect(errorsOf(1, validDraft({ alamat: "", prioritas: "" }))).toEqual({});
  });
});

describe("step 2 · Alamat & Tempat Tinggal", () => {
  it("lets address, RT and living status stay empty", () => {
    expect(errorsOf(2, validDraft({ alamat: "  ", rt: "", status_tinggal: "" }))).toEqual({});
  });

  it("only accepts RT 01-10 and listed living statuses", () => {
    expect(errorsOf(2, validDraft({ rt: "11", status_tinggal: "kos" }))).toEqual({
      rt: "Pilih dari daftar",
      status_tinggal: "Pilih dari daftar",
    });
    expect(errorsOf(2, validDraft({ rt: "10" }))).toEqual({});
  });
});

describe("step 3 · Kontak Darurat", () => {
  it("lets contact 1 stay empty, like contact 2", () => {
    expect(errorsOf(3, validDraft({ kontak_1: { nama: " ", hubungan: "", no_hp: "", terverifikasi: false } }))).toEqual(
      {},
    );
  });

  it("checks a started contact 1 in full, including the phone format", () => {
    expect(
      errorsOf(3, validDraft({ kontak_1: { nama: "", hubungan: "", no_hp: "0712345678", terverifikasi: false } })),
    ).toEqual({
      "kontak_1.nama": "Isi nama kontak",
      "kontak_1.hubungan": "Isi hubungan dengan lansia",
      "kontak_1.no_hp": "Nomor HP harus diawali 08 atau +62",
    });
  });

  it("accepts +62 numbers and stores them as 08xx", () => {
    const data = lansiaSchema(TODAY).parse(
      validDraft({ kontak_1: { nama: "Rina", hubungan: "Anak", no_hp: "+62 800 2222 0001", terverifikasi: false } }),
    );
    expect(data.kontak_1?.no_hp).toBe("080022220001");
  });

  it("rejects phone numbers that are too short or too long (boundaries 10 and 13 digits)", () => {
    const withHp = (no_hp: string) =>
      errorsOf(3, validDraft({ kontak_1: { nama: "Rina", hubungan: "Anak", no_hp, terverifikasi: false } }));
    expect(withHp("080012345")).toHaveProperty("kontak_1.no_hp");
    expect(withHp("0800123456")).toEqual({});
    expect(withHp("0800123456789")).toEqual({});
    expect(withHp("08001234567890")).toHaveProperty("kontak_1.no_hp");
  });

  it("treats an empty contact 2 as none, but a half-filled one as incomplete", () => {
    expect(errorsOf(3, validDraft())).toEqual({});
    expect(
      errorsOf(3, validDraft({ kontak_2: { nama: "Budi", hubungan: "", no_hp: "", terverifikasi: false } })),
    ).toEqual({
      "kontak_2.hubungan": "Isi hubungan dengan lansia",
      "kontak_2.no_hp": "Nomor HP harus diawali 08 atau +62",
    });
  });

  it("keeps a complete contact 2", () => {
    const kontak_2 = { nama: " Budi ", hubungan: "Tetangga", no_hp: "080022220002", terverifikasi: false };
    expect(lansiaSchema(TODAY).parse(validDraft({ kontak_2 })).kontak_2).toEqual({ ...kontak_2, nama: "Budi" });
  });
});

describe("step 4 · Kesehatan", () => {
  it("lets the screening level stay empty but only accepts listed values", () => {
    expect(errorsOf(4, validDraft({ tingkat_kondisi: "" }))).toEqual({});
    expect(errorsOf(4, validDraft({ tingkat_kondisi: "kritis" }))).toEqual({ tingkat_kondisi: "Pilih dari daftar" });
  });

  it("does not allow 'Tidak ada' together with an aid", () => {
    expect(errorsOf(4, validDraft({ alat_bantu: ["tidak_ada", "tongkat"] }))).toEqual({
      alat_bantu: "“Tidak ada” tidak bisa dipilih bersama alat bantu lain",
    });
    expect(errorsOf(4, validDraft({ alat_bantu: ["tongkat", "kacamata"] }))).toEqual({});
  });

  it("rejects unknown or repeated aids", () => {
    expect(errorsOf(4, validDraft({ alat_bantu: ["jetpack"] }))).toHaveProperty("alat_bantu");
    expect(errorsOf(4, validDraft({ alat_bantu: ["tongkat", "tongkat"] }))).toHaveProperty("alat_bantu");
  });
});

describe("step 5 · Kebutuhan", () => {
  it("accepts a checked need without a note (Revisi 1 §5.1 no. 4)", () => {
    expect(errorsOf(5, validDraft({ butuh_pangan: true, ket_pangan: " " }))).toEqual({});
    expect(lansiaSchema(TODAY).parse(validDraft({ butuh_pangan: true, ket_pangan: " " }))).toMatchObject({
      butuh_pangan: true,
      ket_pangan: null,
    });
  });

  it("passes when nothing is checked", () => {
    expect(errorsOf(5, validDraft())).toEqual({});
  });
});

describe("step 6 · Ekonomi & Bantuan", () => {
  it("is all optional", () => {
    expect(errorsOf(6, validDraft())).toEqual({});
  });

  it("keeps free-text social aid status", () => {
    expect(lansiaSchema(TODAY).parse(validDraft({ status_bansos: " PKH " })).status_bansos).toBe("PKH");
  });

  it("rejects values outside the lists", () => {
    expect(errorsOf(6, validDraft({ kondisi_ekonomi: "kaya" }))).toEqual({
      kondisi_ekonomi: "Pilih dari daftar",
    });
  });
});

describe("step 7 · Prioritas & Pendampingan (rule 8.4)", () => {
  it("lets priority and reason stay empty together", () => {
    expect(errorsOf(7, validDraft({ prioritas: "", alasan_prioritas: "" }))).toEqual({});
  });

  it("needs a reason of at least 10 characters once a priority is chosen", () => {
    expect(errorsOf(7, validDraft({ alasan_prioritas: "  " }))).toEqual({
      alasan_prioritas: "Isi alasan prioritas (minimal 10 karakter)",
    });
    expect(errorsOf(7, validDraft({ alasan_prioritas: " pendek  " }))).toEqual({
      alasan_prioritas: "Alasan prioritas minimal 10 karakter",
    });
    expect(errorsOf(7, validDraft({ alasan_prioritas: "1234567890" }))).toEqual({});
    const whole = lansiaSchema(TODAY).safeParse(validDraft({ alasan_prioritas: "" }));
    expect(firstErrors(whole.error!)).toEqual({ alasan_prioritas: "Isi alasan prioritas (minimal 10 karakter)" });
  });

  it("rejects an unknown priority and a short reason without priority", () => {
    expect(errorsOf(7, validDraft({ prioritas: "P5", alasan_prioritas: "pendek" }))).toEqual({
      prioritas: "Pilih dari daftar",
      alasan_prioritas: "Alasan prioritas minimal 10 karakter",
    });
  });

  it("checks the volunteer id format", () => {
    expect(errorsOf(7, validDraft({ pic_relawan_id: "bukan-uuid" }))).toEqual({
      pic_relawan_id: "Pilih relawan dari daftar",
    });
    expect(errorsOf(7, validDraft({ pic_relawan_id: "a0000000-0000-4000-8000-000000000001" }))).toEqual({});
  });

  it("does not accept a last visit in the future", () => {
    expect(errorsOf(7, validDraft({ tanggal_kunjungan_terakhir: "2026-12-03" }))).toEqual({
      tanggal_kunjungan_terakhir: "Tanggal kunjungan tidak boleh di masa depan",
    });
  });
});

describe("step 8 · Foto & Persetujuan", () => {
  it("does not require consent to be recorded (Revisi 1 §5.7)", () => {
    expect(errorsOf(8, validDraft({ setuju_didata: false }))).toEqual({});
  });

  // Revisi 1 §6.5: the photo and its date moved to step 1.
  it("does not accept a photo date in the future, on step 1", () => {
    expect(errorsOf(1, validDraft({ tanggal_foto: "2026-12-03" }))).toEqual({
      tanggal_foto: "Tanggal foto tidak boleh di masa depan",
    });
    expect(stepOfField("tanggal_foto")).toBe(1);
    expect(stepOfField("setuju_difoto")).toBe(8);
  });
});

describe("stepSchema", () => {
  it("has one schema per step", () => {
    expect(STEP_COUNT).toBe(8);
    for (let step = 1; step <= STEP_COUNT; step++) {
      expect(stepSchema(step, TODAY).safeParse(validDraft()).success).toBe(true);
    }
  });

  it.each([0, 9, 1.5])("rejects step %s", (step) => {
    expect(() => stepSchema(step, TODAY)).toThrow(RangeError);
  });
});

describe("firstErrors", () => {
  it("keeps only the first message per field and names root issues 'form'", () => {
    const result = lansiaSchema(TODAY).safeParse("bukan objek");
    expect(firstErrors(result.error!)).toEqual({ form: expect.any(String) });
  });
});

describe("stepOfField (jump to the step of a server-side error)", () => {
  it.each([
    ["nama_lengkap", 1],
    ["rt", 2],
    ["kontak_1.no_hp", 3],
    ["kontak_2", 3],
    ["alat_bantu", 4],
    ["ket_pangan", 5],
    ["status_bansos", 6],
    ["alasan_prioritas", 7],
    ["setuju_didata", 8],
  ])("%s is on step %i", (key, step) => {
    expect(stepOfField(key)).toBe(step);
  });

  it("sends unknown keys and root errors to the last step", () => {
    expect(stepOfField("form")).toBe(STEP_COUNT);
    expect(stepOfField("tidak_ada")).toBe(STEP_COUNT);
  });
});

describe("parseLangkah (?langkah= on the edit page)", () => {
  it("accepts steps 1-8 and ignores anything else", () => {
    expect(parseLangkah("4")).toBe(4);
    expect(parseLangkah(["8", "2"])).toBe(8);
    for (const bad of [undefined, "", "0", "9", "2.5", "x"]) expect(parseLangkah(bad)).toBeUndefined();
  });
});
