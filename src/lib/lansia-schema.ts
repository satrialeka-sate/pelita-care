import { z } from "zod";
import * as O from "./options";
import {
  firstErrors,
  isRealDate,
  maxLength,
  oneOf,
  optionalOneOf,
  optionalText,
  PICK,
  requiredText,
  type ValueOf,
} from "./schema-utils";

export { firstErrors };

// PRD 5.5 + 8: the same rules run in the form (per step, before "Lanjut") and
// in the Server Action (whole form, before saving). Every field is
// allow-listed and length-bounded; unknown keys such as kode, id or foto_path
// are stripped, so the client can never choose them.

export const STEP_COUNT = 8;

const DATE_MIN = "1900-01-01";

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

/** Contacts are optional (Revisi 1 §5.1 no. 3), but once started must be complete. */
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
      // Revisi 1 §6.5: the profile photo (and its date) is on step 1.
      tanggal_foto: optionalDate("Tanggal foto", today),
      tanggal_pendataan: requiredDate("Tanggal pendataan", today),
      status: oneOf(O.STATUS_LANSIA, "Pilih status"),
      nama_lengkap: z
        .string()
        .trim()
        .min(2, "Nama lengkap minimal 2 huruf")
        .max(100, maxLength(100)),
      nama_panggilan: optionalText(50),
      nik,
      jenis_kelamin: optionalOneOf(O.JENIS_KELAMIN),
      tanggal_lahir: optionalDate("Tanggal lahir", today),
      agama: optionalOneOf(O.AGAMA),
    },
    {
      alamat: optionalText(300),
      rt: optionalOneOf(O.RT),
      patokan_rumah: optionalText(200),
      status_tinggal: optionalOneOf(O.STATUS_TINGGAL),
      tinggal_bersama: optionalText(100),
    },
    { kontak_1: kontakOpsional, kontak_2: kontakOpsional },
    {
      faskes_rujukan: optionalOneOf(O.FASKES_RUJUKAN),
      status_jaminan: optionalOneOf(O.STATUS_JAMINAN),
      penyakit_kondisi: optionalText(300),
      tingkat_kondisi: optionalOneOf(O.TINGKAT_KONDISI),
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
      prioritas: optionalOneOf(O.PRIORITAS),
      alasan_prioritas: z
        .string()
        .trim()
        .max(500, maxLength(500))
        .refine((v) => v === "" || v.length >= 10, "Alasan prioritas minimal 10 karakter")
        .transform((v) => v || null),
      tanggal_kunjungan_terakhir: optionalDate("Tanggal kunjungan", today),
      pic_relawan_id: z
        .string()
        .refine((v) => v === "" || z.uuid().safeParse(v).success, "Pilih relawan dari daftar")
        .transform((v) => v || null),
      catatan_terbatas: optionalText(1000),
    },
    {
      // Revisi 1 §5.7 (client decision, replaces rule 8.10): saving no longer
      // waits for consent; the detail page flags it until it is recorded.
      setuju_didata: z.boolean(),
      setuju_difoto: z.boolean(),
      setuju_kontak: z.boolean(),
      pemberi_persetujuan: optionalOneOf(O.PEMBERI_PERSETUJUAN),
    },
  ] as const;
}

const ALASAN_WAJIB = "Isi alasan prioritas (minimal 10 karakter)";

/** A chosen priority needs its reason (panduan database; DB CHECK too). */
function checkAlasan(value: { prioritas: string | null; alasan_prioritas: string | null }, ctx: z.RefinementCtx) {
  if (value.prioritas && !value.alasan_prioritas) {
    ctx.addIssue({ code: "custom", message: ALASAN_WAJIB, path: ["alasan_prioritas"] });
  }
}

/** The whole form; run on the server before saving. */
export function lansiaSchema(today: string) {
  const all = Object.assign({}, ...shapes(today)) as UnionToIntersection<ReturnType<typeof shapes>[number]>;
  return z.object(all).superRefine(checkAlasan).transform(dropUncheckedNotes);
}

type UnionToIntersection<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void
  ? I
  : never;

/** The fields of one step (1-8), checked before "Lanjut". */
export function stepSchema(step: number, today: string) {
  if (!Number.isInteger(step) || step < 1 || step > STEP_COUNT) {
    throw new RangeError(`Langkah ${step} tidak ada`);
  }
  return step === 7 ? z.object(shapes(today)[6]).superRefine(checkAlasan) : z.object(shapes(today)[step - 1]);
}

/** ?langkah= of the edit page (links from the detail page, Revisi 1 §5.5); anything else is ignored. */
export function parseLangkah(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d$/.test(raw)) return undefined;
  const step = Number(raw);
  return step >= 1 && step <= STEP_COUNT ? step : undefined;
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
    agama: "",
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
