import { useId, type ChangeEvent, type ComponentType } from "react";
import { CircleCheck, Info, Lock, Phone, ShieldCheck, Star, TriangleAlert } from "lucide-react";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { Callout } from "@/components/ui/callout";
import { CheckboxCard } from "@/components/ui/checkbox-card";
import { DateInput, ReadonlyInput, SelectInput, TextareaInput, TextInput } from "@/components/ui/input";
import type { RelawanOption } from "@/lib/data/relawan";
import { hitungUsia } from "@/lib/format";
import type { FotoBaru } from "@/lib/foto-olah";
import type { LansiaDraft } from "@/lib/lansia-schema";
import * as O from "@/lib/options";
import { saranPrioritas } from "@/lib/saran-prioritas";
import { ChipGroup, MultiChipGroup, OptionGroup } from "./choice-groups";
import { FormCard } from "./form-card";
import { FotoProfil } from "./foto-profil";

export type StepProps = {
  draft: LansiaDraft;
  errors: Record<string, string>;
  set: <K extends keyof LansiaDraft>(key: K, value: LansiaDraft[K]) => void;
  today: string;
  relawan: readonly RelawanOption[];
  /** Photo chosen in step 8; uploaded after the data is saved. */
  foto: FotoBaru | null;
  setFoto: (file: FotoBaru | null) => void;
  /** A photo is already stored (edit form). */
  adaFoto: boolean;
};

type TextKey = {
  [K in keyof LansiaDraft]: LansiaDraft[K] extends string ? K : never;
}[keyof LansiaDraft];

/** value / onChange / error for a text-like field. */
function bind({ draft, errors, set }: StepProps, key: TextKey) {
  return {
    value: draft[key],
    error: errors[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(key, e.target.value),
  };
}

/** Values for a chip / option group. */
function choice({ draft, errors, set }: StepProps, key: TextKey) {
  return { value: draft[key], error: errors[key], onChange: (v: string) => set(key, v) };
}

const PICK = "Pilih";

// ------------------------------------------------------------- step 1

function Identitas(props: StepProps) {
  const { draft, set } = props;
  const usia = hitungUsia(draft.tanggal_lahir, props.today);
  return (
    <>
      <FotoProfil
        foto={props.foto}
        onFoto={(foto) => {
          props.setFoto(foto);
          if (foto && !draft.tanggal_foto) set("tanggal_foto", props.today);
        }}
        setuju={draft.setuju_difoto}
        onSetuju={(v) => {
          set("setuju_difoto", v);
          if (!v) props.setFoto(null);
        }}
        adaFoto={props.adaFoto}
        error={props.errors.foto}
        dateField={<DateInput label="Tanggal Foto" max={props.today} {...bind(props, "tanggal_foto")} />}
      />
      <FormCard>
        <DateInput label="Tanggal Pendataan" max={props.today} {...bind(props, "tanggal_pendataan")} />
        <ChipGroup label="Status" options={O.STATUS_LANSIA} {...choice(props, "status")} />
      </FormCard>
      <FormCard>
        <TextInput label="Nama Lengkap *" autoComplete="off" maxLength={100} {...bind(props, "nama_lengkap")} />
        <TextInput label="Nama Panggilan" autoComplete="off" maxLength={50} {...bind(props, "nama_panggilan")} />
        <TextInput
          label="NIK KTP"
          inputMode="numeric"
          autoComplete="off"
          maxLength={19}
          help="16 digit, disimpan tersamar."
          {...bind(props, "nik")}
        />
        <ChipGroup label="Jenis Kelamin" options={O.JENIS_KELAMIN} {...choice(props, "jenis_kelamin")} />
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-3">
            <DateInput label="Tanggal Lahir" max={props.today} {...bind(props, "tanggal_lahir")} />
            <ReadonlyInput label="Usia" value={usia === null ? "" : `${usia} tahun`} />
          </div>
          <p className="text-body-s text-muted">Usia terisi otomatis.</p>
        </div>
        <ChipGroup label="Agama" options={O.AGAMA} {...choice(props, "agama")} />
      </FormCard>
    </>
  );
}

// ------------------------------------------------------------- step 2

function Alamat(props: StepProps) {
  return (
    <>
      <FormCard>
        <TextareaInput label="Alamat Lengkap" maxLength={300} {...bind(props, "alamat")} />
        <div className="grid grid-cols-2 gap-3">
          <SelectInput label="RT" options={O.RT} placeholder={PICK} {...bind(props, "rt")} />
          <ReadonlyInput label="RW" value="03" />
        </div>
        <TextInput
          label="Patokan Rumah"
          maxLength={200}
          help="Ciri rumah yang mudah dikenali."
          {...bind(props, "patokan_rumah")}
        />
      </FormCard>
      <FormCard>
        <OptionGroup
          label="Status Tinggal"
          name="status_tinggal"
          options={O.STATUS_TINGGAL}
          {...choice(props, "status_tinggal")}
        />
        <TextInput
          label="Tinggal Bersama Siapa"
          maxLength={100}
          placeholder="Misalnya anak dan cucu"
          {...bind(props, "tinggal_bersama")}
        />
      </FormCard>
    </>
  );
}

// ------------------------------------------------------------- step 3

function KontakCard({ props, urutan }: { props: StepProps; urutan: 1 | 2 }) {
  const key = `kontak_${urutan}` as const;
  const kontak = props.draft[key];
  const update = (part: keyof typeof kontak, value: string | boolean) => props.set(key, { ...kontak, [part]: value });
  const error = (part: string) => props.errors[`${key}.${part}`];
  // An older free-text relationship stays selectable.
  const hubungan = O.HUBUNGAN_KONTAK.some((o) => o.value === kontak.hubungan) || !kontak.hubungan
    ? O.HUBUNGAN_KONTAK
    : [...O.HUBUNGAN_KONTAK, { value: kontak.hubungan, label: kontak.hubungan }];

  return (
    <FormCard icon={Phone} title={`Kontak Darurat ${urutan}`} subtitle={urutan === 1 ? "Wajib diisi" : "Opsional"}>
      <TextInput
        label="Nama Kontak"
        autoComplete="off"
        maxLength={100}
        value={kontak.nama}
        error={error("nama")}
        onChange={(e) => update("nama", e.target.value)}
      />
      <SelectInput
        label="Hubungan dengan Lansia"
        options={hubungan}
        placeholder={PICK}
        value={kontak.hubungan}
        error={error("hubungan")}
        onChange={(e) => update("hubungan", e.target.value)}
      />
      <TextInput
        label="No. HP"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        maxLength={20}
        value={kontak.no_hp}
        error={error("no_hp")}
        onChange={(e) => update("no_hp", e.target.value)}
      />
      <CheckboxCard
        label="Nomor aktif & bersedia dihubungi"
        checked={kontak.terverifikasi}
        onChange={(checked) => update("terverifikasi", checked)}
      />
    </FormCard>
  );
}

function Kontak(props: StepProps) {
  return (
    <>
      <Callout tone="info" icon={CircleCheck} title="Verifikasi kontak">
        Nomor aktif dan bersedia dihubungi.
      </Callout>
      <KontakCard props={props} urutan={1} />
      <KontakCard props={props} urutan={2} />
    </>
  );
}

// ------------------------------------------------------------- step 4

function Kesehatan(props: StepProps) {
  const { draft, errors, set } = props;
  /** "Tidak ada" and the aids exclude each other. */
  const setAlatBantu = (next: string[]) => {
    const pickedNone = next.includes("tidak_ada") && !draft.alat_bantu.includes("tidak_ada");
    set("alat_bantu", pickedNone ? ["tidak_ada"] : next.filter((v) => v !== "tidak_ada"));
  };
  return (
    <>
      <Callout tone="warning" icon={TriangleAlert} title="Bukan diagnosis medis">
        Penilaian klinis oleh tenaga kesehatan.
      </Callout>
      <FormCard>
        <SelectInput label="Faskes Rujukan" options={O.FASKES_RUJUKAN} placeholder={PICK} {...bind(props, "faskes_rujukan")} />
        <SelectInput
          label="Status BPJS / Jaminan"
          options={O.STATUS_JAMINAN}
          placeholder={PICK}
          {...bind(props, "status_jaminan")}
        />
        <TextareaInput label="Penyakit / Kondisi Saat Ini" maxLength={300} {...bind(props, "penyakit_kondisi")} />
      </FormCard>
      <FormCard>
        <OptionGroup
          label="Tingkat Kondisi (skrining)"
          name="tingkat_kondisi"
          options={O.TINGKAT_KONDISI}
          {...choice(props, "tingkat_kondisi")}
        />
        <ChipGroup label="Mobilitas" options={O.MOBILITAS} clearable {...choice(props, "mobilitas")} />
        <ChipGroup label="Risiko Jatuh" options={O.RISIKO_JATUH} clearable {...choice(props, "risiko_jatuh")} />
        <MultiChipGroup
          label="Alat Bantu (boleh lebih dari satu)"
          options={O.ALAT_BANTU}
          value={draft.alat_bantu}
          error={errors.alat_bantu}
          onChange={setAlatBantu}
        />
      </FormCard>
    </>
  );
}

// ------------------------------------------------------------- step 5

const NEEDS = [
  ["kesehatan", "Kebutuhan kesehatan / obat"],
  ["pendampingan", "Kebutuhan pendampingan"],
  ["sosial", "Kebutuhan sosial / emosional"],
  ["pangan", "Kebutuhan pangan"],
  ["transportasi", "Kebutuhan transportasi"],
  ["rumah", "Kebutuhan rumah / lingkungan"],
] as const;

function Kebutuhan(props: StepProps) {
  return (
    <>
      <Callout tone="info" icon={Info}>
        Dipakai untuk memilih program bantuan.
      </Callout>
      {NEEDS.map(([need, label]) => {
        const flag = `butuh_${need}` as const;
        const checked = props.draft[flag];
        return (
          <FormCard key={need}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => props.set(flag, e.target.checked)}
                className="size-6 shrink-0 accent-primary"
              />
              <span className="text-body text-text">{label}</span>
            </label>
            {checked && <TextInput label="Keterangan" maxLength={300} {...bind(props, `ket_${need}`)} />}
          </FormCard>
        );
      })}
    </>
  );
}

// ------------------------------------------------------------- step 6

function Ekonomi(props: StepProps) {
  const listId = useId();
  return (
    <>
      <Callout tone="danger" icon={Lock} title="Data sensitif">
        Jangan catat PIN, kata sandi, atau nomor rekening.
      </Callout>
      <FormCard>
        <SelectInput
          label="Sumber Pendapatan Utama"
          options={O.SUMBER_PENDAPATAN}
          placeholder={PICK}
          {...bind(props, "sumber_pendapatan_utama")}
        />
        <SelectInput
          label="Sumber Pendapatan Tambahan"
          options={O.SUMBER_PENDAPATAN}
          placeholder={PICK}
          {...bind(props, "sumber_pendapatan_tambahan")}
        />
        <ChipGroup
          label="Rentang Pendapatan / Bulan"
          options={O.RENTANG_PENDAPATAN}
          clearable
          {...choice(props, "rentang_pendapatan")}
        />
        <SelectInput
          label="Penanggung Biaya Utama"
          options={O.PENANGGUNG_BIAYA}
          placeholder={PICK}
          {...bind(props, "penanggung_biaya")}
        />
      </FormCard>
      <FormCard>
        <OptionGroup
          label="Kondisi Ekonomi Keluarga"
          name="kondisi_ekonomi"
          options={O.KONDISI_EKONOMI}
          {...choice(props, "kondisi_ekonomi")}
        />
        <TextInput
          label="Status Bantuan Sosial"
          list={listId}
          maxLength={100}
          help="Contoh: PKH, BPNT, BLT."
          {...bind(props, "status_bansos")}
        />
        <datalist id={listId}>
          {O.STATUS_BANSOS.map((o) => (
            <option key={o.value} value={o.value} />
          ))}
        </datalist>
      </FormCard>
    </>
  );
}

// ------------------------------------------------------------- step 7

const PRIORITAS_OPTIONS = O.PRIORITAS.map((p) => ({ ...p, label: `${p.value} · ${p.label}` }));

function Prioritas(props: StepProps) {
  const saran = saranPrioritas(props.draft);
  const saranId = useId();
  const relawan = props.relawan.map((r) => ({ value: r.id, label: r.nama }));
  return (
    <>
      <Callout tone="warning" icon={TriangleAlert} title="Jangan hanya berdasarkan usia">
        Lihat kesehatan, aktivitas, keluarga, ekonomi, dan kebutuhan.
      </Callout>
      <section
        aria-labelledby={saranId}
        className="flex flex-col gap-2 rounded-2xl border border-dashed border-primary bg-surface px-4 py-3"
      >
        <p id={saranId} className="flex items-center gap-2 text-body-s text-primary">
          <Star aria-hidden className="size-5" />
          Saran dari isian Anda
        </p>
        {saran ? (
          <>
            <p className="text-body-s text-text">{saran.alasan}</p>
            <span>
              <BadgePrioritas prioritas={saran.prioritas} />
            </span>
          </>
        ) : (
          // Revisi 1 §5.1 no. 6: no suggestion until the screening level is known.
          <p className="text-body-s text-text-2">Isi tingkat kondisi di langkah 4 untuk melihat saran.</p>
        )}
      </section>
      <FormCard>
        <OptionGroup
          label="Prioritas Pelayanan"
          name="prioritas"
          options={PRIORITAS_OPTIONS}
          {...choice(props, "prioritas")}
        />
        <TextareaInput label="Alasan Prioritas" maxLength={500} {...bind(props, "alasan_prioritas")} />
      </FormCard>
      <FormCard>
        <DateInput label="Tanggal Kunjungan Terakhir" max={props.today} {...bind(props, "tanggal_kunjungan_terakhir")} />
        <SelectInput label="PIC / Relawan" options={relawan} placeholder="Pilih relawan" {...bind(props, "pic_relawan_id")} />
        <TextareaInput
          label="Catatan Terbatas"
          maxLength={1000}
          help="Hanya untuk Koordinator & PIC."
          {...bind(props, "catatan_terbatas")}
        />
      </FormCard>
    </>
  );
}

// ------------------------------------------------------------- step 8

const DASH = "—";
const labelOf = (options: readonly O.Option[], value: string) => options.find((o) => o.value === value)?.label;

function Ringkasan({ draft, relawan }: StepProps) {
  const headingId = useId();
  const nama = draft.nama_lengkap.trim();
  const panggilan = draft.nama_panggilan.trim();
  const kondisi = [
    labelOf(O.TINGKAT_KONDISI, draft.tingkat_kondisi),
    draft.risiko_jatuh && `risiko jatuh ${labelOf(O.RISIKO_JATUH, draft.risiko_jatuh)?.toLowerCase()}`,
  ].filter(Boolean);
  const prioritas = O.PRIORITAS.find((p) => p.value === draft.prioritas)?.value;

  const rows: Array<[string, React.ReactNode]> = [
    ["Nama", [nama, panggilan && `(${panggilan})`].filter(Boolean).join(" ") || DASH],
    ["RT / RW", draft.rt ? `${draft.rt} / 03` : DASH],
    ["Kondisi", kondisi.length ? kondisi.join(" · ") : DASH],
    ["PIC", relawan.find((r) => r.id === draft.pic_relawan_id)?.nama ?? DASH],
    ["Prioritas", prioritas ? <BadgePrioritas prioritas={prioritas} /> : DASH],
  ];

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-3xl bg-surface p-4 shadow-sm">
      <h3 id={headingId} className="text-h3 text-navy">
        Ringkasan sebelum disimpan
      </h3>
      <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-2 text-body-s">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-text-2">{label}</dt>
            <dd className="text-text">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Persetujuan(props: StepProps) {
  const { draft, errors, set } = props;
  return (
    <>
      <FormCard icon={ShieldCheck} title="Persetujuan" subtitle="Jelaskan tujuan pendataan dulu.">
        <div className="flex flex-col gap-2">
          <CheckboxCard
            label="Setuju didata oleh Pelita Care"
            checked={draft.setuju_didata}
            onChange={(v) => set("setuju_didata", v)}
          />
          {errors.setuju_didata && (
            <p role="alert" className="text-body-s text-danger">
              {errors.setuju_didata}
            </p>
          )}
        </div>
        <CheckboxCard
          label="Setuju difoto"
          checked={draft.setuju_difoto}
          onChange={(v) => {
            set("setuju_difoto", v);
            if (!v) props.setFoto(null);
          }}
        />
        <CheckboxCard
          label="Setuju kontak darurat dihubungi"
          checked={draft.setuju_kontak}
          onChange={(v) => set("setuju_kontak", v)}
        />
        <SelectInput
          label="Yang Memberi Persetujuan"
          options={O.PEMBERI_PERSETUJUAN}
          placeholder={PICK}
          help="Atau wali yang sah."
          {...bind(props, "pemberi_persetujuan")}
        />
      </FormCard>
      <Ringkasan {...props} />
    </>
  );
}

export const STEPS: ReadonlyArray<{ title: string; subtitle?: string; Component: ComponentType<StepProps> }> = [
  { title: "Identitas & Status", Component: Identitas },
  { title: "Alamat & Tempat Tinggal", subtitle: "Agar relawan mudah menemukan rumah.", Component: Alamat },
  { title: "Kontak Darurat", subtitle: "Orang yang dihubungi bila perlu.", Component: Kontak },
  { title: "Kesehatan", subtitle: "Untuk menentukan kebutuhan layanan.", Component: Kesehatan },
  { title: "Kebutuhan", subtitle: "Centang yang dibutuhkan.", Component: Kebutuhan },
  { title: "Ekonomi & Bantuan", subtitle: "Agar bantuan tepat sasaran.", Component: Ekonomi },
  { title: "Prioritas & Pendampingan", subtitle: "Seberapa cepat perlu ditindaklanjuti.", Component: Prioritas },
  { title: "Foto & Persetujuan", subtitle: "Langkah terakhir.", Component: Persetujuan },
];
