import { z } from "zod";
import * as O from "./options";
import type { Option } from "./options";

// PRD 5.5 + 8: the same rules run in the form (per step, before "Lanjut") and
// in the Server Action (whole form, before saving). Every field is
// allow-listed and length-bounded; unknown keys such as kode, id or foto_path
// are stripped, so the client can never choose them.

export const STEP_COUNT = 8;

const PICK = "Pilih dari daftar";
const DATE_MIN = "1900-01-01";

const maxLength = (max: number) => `Maksimal ${max} karakter`;

type ValueOf<T extends readonly Option[]> = T[number]["value"];

/** A required choice from an option list. */
function oneOf<T extends readonly Option[]>(options: T, error: string) {
  const values: readonly string[] = options.map((o) => o.value);
  return z
    .string()
    .refine((v) => values.includes(v), error)
    .transform((v) => v as ValueOf<T>);
}

/** An optional choice: "" means not chosen and is stored as null. */
function optionalOneOf<T extends readonly Option[]>(options: T) {
  const values: readonly string[] = options.map((o) => o.value);
  return z
    .string()
    .refine((v) => v === "" || values.includes(v), PICK)
    .transform((v) => (v === "" ? null : (v as ValueOf<T>)));
}

const requiredText = (error: string, max: number) =>
  z.string().trim().min(1, error).max(max, maxLength(max));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, maxLength(max))
    .transform((v) => v || null);

/** "YYYY-MM-DD" that exists on the calendar. */
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** A date that is real, not before 1900 and not after today (Jakarta). */
function dateField(label: string, today: string, required: boolean) {
  return z
    .string()
    .trim()
    .superRefine((v, ctx) => {
      if (v === "") {
        if (required) ctx.addIssue({ code: "custom", message: `Isi ${label.toLowerCase()}` });
      } else if (!isRealDate(v) || v < DATE_MIN) {
        ctx.addIssue({ code: "custom", message: "Tanggal tidak valid" });
      } else if (v > today) {
        ctx.addIssue({ code: "custom", message: `${label} tidak boleh di masa depan` });
      }
    });
}

const requiredDate = (label: string, today: string) => dateField(label, today, true);
const optionalDate = (label: string, today: string) =>
  dateField(label, today, false).transform((v) => v || null);

/** PRD 7 no. 47: the date of a newly uploaded photo (required once there is a photo). */
export const tanggalFotoSchema = (today: string) => requiredDate("Tanggal foto", today);

/** Rule 8.12: phone numbers are stored as 08xx without spaces. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s\-.()]/g, "");
  return digits.startsWith("+62") ? `0${digits.slice(3)}` : digits;
}

const phone = z
  .string()
  .transform(normalizePhone)
  .refine((v) => /^08\d{8,11}$/.test(v), "Nomor HP harus diawali 08 atau +62");

const nik = z
  .string()
  .transform((v) => v.replace(/\s+/g, ""))
  .refine((v) => v === "" || /^\d{16}$/.test(v), "NIK harus 16 angka")
  .transform((v) => v || null);

const kontak = z.object({
  nama: requiredText("Isi nama kontak", 100),
  hubungan: requiredText("Isi hubungan dengan lansia", 50),
  no_hp: phone,
  terverifikasi: z.boolean(),
});

const kontakDraft = z.object({
  nama: z.string(),
  hubungan: z.string(),
  no_hp: z.string(),
  terverifikasi: z.boolean(),
});

const isBlankKontak = (k: z.input<typeof kontakDraft>) => !`${k.nama}${k.hubungan}${k.no_hp}`.trim();

/** Contact 2 is optional, but once started it must be complete. */
const kontakOpsional = kontakDraft
  .superRefine((value, ctx) => {
    if (isBlankKontak(value)) return;
    for (const issue of kontak.safeParse(value).error?.issues ?? []) {
      ctx.addIssue({ code: "custom", message: issue.message, path: issue.path });
    }
  })
  .transform((value) => (isBlankKontak(value) ? null : kontak.parse(value)));

const alatBantu = z
  .array(z.string())
  .superRefine((items, ctx) => {
    const values: readonly string[] = O.ALAT_BANTU.map((o) => o.value);
    if (items.some((v) => !values.includes(v))) {
      ctx.addIssue({ code: "custom", message: PICK });
    } else if (new Set(items).size !== items.length) {
      ctx.addIssue({ code: "custom", message: "Alat bantu dipilih dua kali" });
    } else if (items.includes("tidak_ada") && items.length > 1) {
      ctx.addIssue({ code: "custom", message: "“Tidak ada” tidak bisa dipilih bersama alat bantu lain" });
    }
  })
  .transform((items) => items as ValueOf<typeof O.ALAT_BANTU>[]);

const NEED_KEYS = ["kesehatan", "pendampingan", "sosial", "pangan", "transportasi", "rumah"] as const;
type NeedKey = (typeof NEED_KEYS)[number];
type Needs = Record<`butuh_${NeedKey}`, boolean> & Record<`ket_${NeedKey}`, string | null>;

const needShape = Object.fromEntries(
  NEED_KEYS.flatMap((k) => [
    [`butuh_${k}`, z.boolean()],
    [`ket_${k}`, optionalText(300)],
  ]),
) as { [K in NeedKey as `butuh_${K}`]: z.ZodBoolean } & {
  [K in NeedKey as `ket_${K}`]: ReturnType<typeof optionalText>;
};

/** A checked need must say what is needed (PRD 7 no. 29-34). */
function checkNeeds(value: Needs, ctx: z.RefinementCtx) {
  for (const k of NEED_KEYS) {
    if (value[`butuh_${k}`] && !value[`ket_${k}`]) {
      ctx.addIssue({ code: "custom", message: "Tuliskan keterangan kebutuhan", path: [`ket_${k}`] });
    }
  }
}

/** The note of an unchecked need is left over from editing; drop it. */
function dropUncheckedNotes<T extends Needs>(value: T): T {
  const result = { ...value };
  for (const k of NEED_KEYS) {
    if (!result[`butuh_${k}`]) result[`ket_${k}`] = null;
  }
  return result;
}

function shapes(today: string) {
  return [
    {
      tanggal_pendataan: requiredDate("Tanggal pendataan", today),
      status: oneOf(O.STATUS_LANSIA, "Pilih status"),
      nama_lengkap: z
        .string()
        .trim()
        .min(2, "Nama lengkap minimal 2 huruf")
        .max(100, maxLength(100)),
      nama_panggilan: optionalText(50),
      nik,
      jenis_kelamin: oneOf(O.JENIS_KELAMIN, "Pilih jenis kelamin"),
      tanggal_lahir: requiredDate("Tanggal lahir", today),
    },
    {
      alamat: requiredText("Isi alamat lengkap", 300),
      rt: oneOf(O.RT, "Pilih RT"),
      patokan_rumah: optionalText(200),
      status_tinggal: oneOf(O.STATUS_TINGGAL, "Pilih status tinggal"),
      tinggal_bersama: optionalText(100),
    },
    { kontak_1: kontak, kontak_2: kontakOpsional },
    {
      faskes_rujukan: optionalOneOf(O.FASKES_RUJUKAN),
      status_jaminan: optionalOneOf(O.STATUS_JAMINAN),
      penyakit_kondisi: optionalText(300),
      tingkat_kondisi: oneOf(O.TINGKAT_KONDISI, "Pilih tingkat kondisi"),
      mobilitas: optionalOneOf(O.MOBILITAS),
      risiko_jatuh: optionalOneOf(O.RISIKO_JATUH),
      alat_bantu: alatBantu,
    },
    needShape,
    {
      sumber_pendapatan_utama: optionalOneOf(O.SUMBER_PENDAPATAN),
      sumber_pendapatan_tambahan: optionalOneOf(O.SUMBER_PENDAPATAN),
      rentang_pendapatan: optionalOneOf(O.RENTANG_PENDAPATAN),
      penanggung_biaya: optionalOneOf(O.PENANGGUNG_BIAYA),
      kondisi_ekonomi: optionalOneOf(O.KONDISI_EKONOMI),
      status_bansos: optionalText(100),
    },
    {
      prioritas: oneOf(O.PRIORITAS, "Pilih prioritas"),
      alasan_prioritas: z
        .string()
        .trim()
        .min(10, "Alasan prioritas minimal 10 karakter")
        .max(500, maxLength(500)),
      tanggal_kunjungan_terakhir: optionalDate("Tanggal kunjungan", today),
      pic_relawan_id: z
        .string()
        .refine((v) => v === "" || z.uuid().safeParse(v).success, "Pilih relawan dari daftar")
        .transform((v) => v || null),
      catatan_terbatas: optionalText(1000),
    },
    {
      // PRD 8.10: nothing is stored without consent to be recorded.
      setuju_didata: z
        .boolean()
        .refine((v) => v, "Data hanya boleh disimpan bila lansia atau wali setuju didata"),
      setuju_difoto: z.boolean(),
      setuju_kontak: z.boolean(),
      pemberi_persetujuan: optionalOneOf(O.PEMBERI_PERSETUJUAN),
      tanggal_foto: optionalDate("Tanggal foto", today),
    },
  ] as const;
}

/** The whole form; run on the server before saving. */
export function lansiaSchema(today: string) {
  const all = Object.assign({}, ...shapes(today)) as UnionToIntersection<ReturnType<typeof shapes>[number]>;
  return z.object(all).superRefine(checkNeeds).transform(dropUncheckedNotes);
}

type UnionToIntersection<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void
  ? I
  : never;

/** The fields of one step (1-8), checked before "Lanjut". */
export function stepSchema(step: number, today: string) {
  if (!Number.isInteger(step) || step < 1 || step > STEP_COUNT) {
    throw new RangeError(`Langkah ${step} tidak ada`);
  }
  return step === 5 ? z.object(needShape).superRefine(checkNeeds) : z.object(shapes(today)[step - 1]);
}

/** Step (1-8) holding a field, from an error key such as "kontak_1.no_hp"; unknown keys go to the last step. */
export function stepOfField(key: string): number {
  const field = key.split(".")[0];
  const index = shapes("").findIndex((shape) => field in shape);
  return index === -1 ? STEP_COUNT : index + 1;
}

/** What the form holds while it is being filled in. */
export type LansiaDraft = z.input<ReturnType<typeof lansiaSchema>>;
/** Clean values ready for the database. */
export type LansiaInput = z.output<ReturnType<typeof lansiaSchema>>;

const blankKontak = { nama: "", hubungan: "", no_hp: "", terverifikasi: false };

export function emptyDraft(today: string): LansiaDraft {
  return {
    tanggal_pendataan: today,
    status: "aktif",
    nama_lengkap: "",
    nama_panggilan: "",
    nik: "",
    jenis_kelamin: "",
    tanggal_lahir: "",
    alamat: "",
    rt: "",
    patokan_rumah: "",
    status_tinggal: "",
    tinggal_bersama: "",
    kontak_1: { ...blankKontak },
    kontak_2: { ...blankKontak },
    faskes_rujukan: "",
    status_jaminan: "",
    penyakit_kondisi: "",
    tingkat_kondisi: "",
    mobilitas: "",
    risiko_jatuh: "",
    alat_bantu: [],
    ...(Object.fromEntries(NEED_KEYS.flatMap((k) => [[`butuh_${k}`, false], [`ket_${k}`, ""]])) as Record<
      `butuh_${NeedKey}`,
      boolean
    > &
      Record<`ket_${NeedKey}`, string>),
    sumber_pendapatan_utama: "",
    sumber_pendapatan_tambahan: "",
    rentang_pendapatan: "",
    penanggung_biaya: "",
    kondisi_ekonomi: "",
    status_bansos: "",
    prioritas: "",
    alasan_prioritas: "",
    tanggal_kunjungan_terakhir: "",
    pic_relawan_id: "",
    catatan_terbatas: "",
    setuju_didata: false,
    setuju_difoto: false,
    setuju_kontak: false,
    pemberi_persetujuan: "",
    tanggal_foto: "",
  };
}

/** One message per field, keyed by its dotted path ("kontak_1.no_hp"); root issues go to "form". */
export function firstErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    errors[key] ??= issue.message;
  }
  return errors;
}
