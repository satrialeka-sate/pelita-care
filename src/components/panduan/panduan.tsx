import { useId, type ReactNode } from "react";
import {
  Activity,
  CalendarDays,
  FileText,
  Heart,
  Lock,
  Phone,
  Shield,
  Star,
  TriangleAlert,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/components/ui/cn";
import { prioritasLabel, type Prioritas } from "@/lib/options";

// Text copied verbatim from the client's guide (PRD 5.8, Figma 1.8). The
// chip lists are the guide's wording, not the form's option labels.

const PRIORITAS_INFO: ReadonlyArray<{ value: Prioritas; text: string; box: string; title: string; dot: string }> = [
  {
    value: "P1",
    text: "Kondisi berat/darurat, atau tinggal sendiri tanpa dukungan, mobilitas sangat terbatas, atau kebutuhan dasar tidak terpenuhi. Perlu tindak lanjut segera.",
    box: "bg-p1-bg",
    title: "text-p1",
    dot: "bg-p1-fill",
  },
  {
    value: "P2",
    text: "Penyakit/kondisi sedang dengan dukungan terbatas, rentan ekonomi, atau sering membutuhkan pendampingan.",
    box: "bg-p2-bg",
    title: "text-p2",
    dot: "bg-p2-fill",
  },
  {
    value: "P3",
    text: "Kondisi relatif stabil tetapi ada kebutuhan berkala atau risiko sosial/ekonomi.",
    box: "bg-p3-bg",
    title: "text-p3",
    dot: "bg-p3-fill",
  },
  {
    value: "P4",
    text: "Relatif mandiri dan dukungan keluarga memadai; tetap dipantau berkala.",
    box: "bg-p4-bg",
    title: "text-p4",
    dot: "bg-p4-fill",
  },
];

const SUMBER_PENDAPATAN = [
  "Pensiun",
  "Bantuan anak/keluarga",
  "Usaha/pekerjaan",
  "Bantuan sosial",
  "Tabungan/aset",
  "Tidak ada penghasilan tetap",
  "Lainnya",
];

const KEBUTUHAN = [
  "Kesehatan/obat",
  "Pangan",
  "Transportasi",
  "Pendampingan",
  "Sosial/emosional",
  "Alat bantu",
  "Aksesibilitas rumah",
  "Administrasi jaminan kesehatan",
];

function GuideCard({
  icon: Icon,
  title,
  danger,
  children,
}: {
  icon: LucideIcon;
  title: string;
  danger?: boolean;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-3xl bg-surface p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            danger ? "bg-p1-bg text-danger" : "bg-primary-soft text-primary",
          )}
        >
          <Icon className="size-5" />
        </span>
        <h2 id={headingId} className="text-h3 text-navy">
          {title}
        </h2>
      </div>
      <div className="mt-3 text-body text-text-2">{children}</div>
    </section>
  );
}

function ChipList({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="rounded-full bg-bg px-3 py-1.5 text-body-s text-text-2">
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Static guide for volunteers (PRD 5.8). No "Darurat medis" card. */
export function PanduanDatabase() {
  return (
    <div className="flex flex-col gap-4 px-4">
      <p className="text-body text-text-2">Baca sebelum mendata.</p>
      <GuideCard icon={FileText} title="Penggunaan">
        <p>
          Satu baris untuk satu lansia. Gunakan ID unik, misalnya PC-RW03-0001. Isi data seperlunya dan perbarui
          setiap ada perubahan.
        </p>
      </GuideCard>
      <GuideCard icon={CalendarDays} title="Usia">
        <p>Kolom usia dihitung otomatis dari tanggal lahir.</p>
      </GuideCard>
      <GuideCard icon={Activity} title="Kategori kesehatan">
        <p>
          Ringan / Sedang / Berat adalah skrining kebutuhan pelayanan sosial, bukan diagnosis medis. Penilaian klinis
          dilakukan oleh tenaga kesehatan.
        </p>
      </GuideCard>
      <GuideCard icon={Star} title="Prioritas pelayanan">
        <ul className="flex flex-col gap-2">
          {PRIORITAS_INFO.map((p) => (
            <li key={p.value} data-prioritas={p.value} className={cn("rounded-2xl px-3 py-3", p.box)}>
              <p className={cn("flex items-center gap-1.5 text-label", p.title)}>
                <span aria-hidden className={cn("size-2 rounded-full", p.dot)} />
                {prioritasLabel(p.value)}
              </p>
              <p className="mt-1 text-body-s text-text">{p.text}</p>
            </li>
          ))}
        </ul>
      </GuideCard>
      <GuideCard icon={TriangleAlert} title="Jangan hanya berdasarkan usia">
        <p>Prioritas ditentukan dari gabungan kesehatan, kemampuan aktivitas, dukungan keluarga, ekonomi, dan kebutuhan lansia.</p>
      </GuideCard>
      <GuideCard icon={Lock} title="Privasi">
        <p>
          Data kesehatan, kondisi ekonomi, NIK/BPJS, foto, dan nomor kontak adalah data pribadi. Batasi akses sesuai
          tugas, simpan di akun/perangkat aman, dan jangan bagikan ke grup umum.
        </p>
      </GuideCard>
      <GuideCard icon={Shield} title="Persetujuan">
        <p>
          Jelaskan tujuan pendataan. Minta persetujuan lansia/wali yang sah untuk pendataan, foto, dan menghubungi
          kontak darurat. Foto bukan syarat untuk menerima bantuan.
        </p>
      </GuideCard>
      <GuideCard icon={Phone} title="Kontak darurat">
        <p>Verifikasi nomor aktif, hubungan dengan lansia, dan kesediaan kontak untuk dihubungi.</p>
      </GuideCard>
      <GuideCard icon={Wallet} title="Sumber pendapatan">
        <p>Pilihan yang tersedia:</p>
        <ChipList items={SUMBER_PENDAPATAN} />
      </GuideCard>
      <GuideCard icon={Heart} title="Kebutuhan">
        <p>Jenis kebutuhan yang dicatat:</p>
        <ChipList items={KEBUTUHAN} />
      </GuideCard>
      <GuideCard icon={X} title="Data yang tidak perlu" danger>
        <p>Jangan catat PIN, password, data rekening lengkap, atau informasi pribadi yang tidak relevan.</p>
      </GuideCard>
    </div>
  );
}
