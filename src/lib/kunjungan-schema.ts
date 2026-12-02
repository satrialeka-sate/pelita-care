import { z } from "zod";
import { JAM_KUNJUNGAN, JENIS_KUNJUNGAN, KEGIATAN_KUNJUNGAN, PENGINGAT, type Option } from "./options";
import { isRealDate, oneOf, optionalText, PICK, type ValueOf } from "./schema-utils";

// PRD 6.2: the same rules run in the form and in the Server Action. Unknown
// keys (status, laporan fields, id) are stripped, so the client cannot set them.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const uuid = (error: string) => z.string().regex(UUID, error);

/** A de-duplicated subset of an option list. */
function someOf<T extends readonly Option[]>(options: T) {
  const values: readonly string[] = options.map((o) => o.value);
  return z
    .array(z.string())
    .max(options.length * 2, PICK)
    .refine((items) => items.every((v) => values.includes(v)), PICK)
    .transform((items) => [...new Set(items)] as ValueOf<T>[]);
}

/** A real date, not before today (Jakarta). */
const tanggalKunjungan = (today: string) =>
  z
    .string()
    .trim()
    .superRefine((v, ctx) => {
      if (v === "") ctx.addIssue({ code: "custom", message: "Isi tanggal kunjungan" });
      else if (!isRealDate(v)) ctx.addIssue({ code: "custom", message: "Tanggal tidak valid" });
      else if (v < today) ctx.addIssue({ code: "custom", message: "Tanggal tidak boleh sebelum hari ini" });
    });

export function jadwalSchema(today: string) {
  return z
    .object({
      lansia_id: uuid("Pilih lansia yang dikunjungi"),
      tanggal: tanggalKunjungan(today),
      jam: oneOf(JAM_KUNJUNGAN, "Pilih jam kunjungan"),
      jenis: oneOf(JENIS_KUNJUNGAN, PICK),
      rencana_kegiatan: someOf(KEGIATAN_KUNJUNGAN).refine((v) => v.length > 0, "Pilih minimal satu kegiatan"),
      relawan_1_id: uuid("Pilih relawan 1"),
      relawan_2_id: z
        .string()
        .refine((v) => v === "" || UUID.test(v), PICK)
        .transform((v) => v || null),
      // "Tidak perlu" excludes the other reminders.
      pengingat: someOf(PENGINGAT).transform((v) =>
        v.includes("tidak_perlu") ? (["tidak_perlu"] as typeof v) : v,
      ),
      catatan_relawan: optionalText(500),
    })
    .refine((d) => d.relawan_2_id === null || d.relawan_2_id !== d.relawan_1_id, {
      message: "Relawan 2 harus berbeda dari Relawan 1",
      path: ["relawan_2_id"],
    });
}

export type JadwalDraft = z.input<ReturnType<typeof jadwalSchema>>;
export type JadwalInput = z.output<ReturnType<typeof jadwalSchema>>;

/** A new schedule for today; with a lansia, its PIC becomes Relawan 1 (PRD 6.2). */
export function emptyJadwal(
  today: string,
  lansia?: { id: string; pic_relawan_id: string | null },
): JadwalDraft {
  return {
    lansia_id: lansia?.id ?? "",
    tanggal: today,
    jam: "",
    jenis: "rutin",
    rencana_kegiatan: [],
    relawan_1_id: lansia?.pic_relawan_id ?? "",
    relawan_2_id: "",
    pengingat: [],
    catatan_relawan: "",
  };
}
