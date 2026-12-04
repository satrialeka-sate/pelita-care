import { CalendarDays, Car, Check, Gift, HeartPulse, Siren, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { jadwalHref } from "@/lib/jadwal-query";
import type { TindakLanjut } from "@/lib/laporan-schema";

const ICON: Record<string, LucideIcon> = {
  darurat: Siren,
  kesehatan: HeartPulse,
  pangan: Gift,
  transportasi: Car,
  jadwal: CalendarDays,
};

type LaporanTerkirimProps = {
  /** Relawan 1, thanked by name. */
  relawan: string;
  tanggal: string;
  lansiaId: string;
  tindakLanjut: readonly TindakLanjut[];
};

/** Laporan Terkirim (PRD 6.5, Figma 2.4). Follow-ups are a summary only. */
export function LaporanTerkirim({ relawan, tanggal, lansiaId, tindakLanjut }: LaporanTerkirimProps) {
  return (
    <main className="flex flex-1 flex-col items-center gap-6 px-4 pt-16 pb-8">
      <span aria-hidden className="flex size-32 items-center justify-center rounded-full bg-success-bg">
        <span className="flex size-14 items-center justify-center rounded-full border-2 border-success text-success">
          <Check className="size-7" />
        </span>
      </span>
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-h1 text-navy">Laporan terkirim</h1>
        <p className="text-body text-text-2">{`Terima kasih, ${relawan}!`}</p>
      </div>

      <section aria-labelledby="tindak-lanjut" className="flex w-full flex-col gap-3 rounded-3xl bg-surface p-4 shadow-sm">
        <h2 id="tindak-lanjut" className="text-h3 text-navy">
          Tindak lanjut
        </h2>
        {tindakLanjut.length === 0 ? (
          <p className="text-body-s text-text-2">Tidak ada tindak lanjut.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {tindakLanjut.map(({ jenis, judul, keterangan }) => {
                const Icon = ICON[jenis] ?? Users;
                return (
                  <li key={jenis} className="flex items-center gap-3">
                    <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon className="size-5" />
                    </span>
                    <div className="flex flex-col">
                      <span className="text-body-s font-semibold text-navy">{judul}</span>
                      <span className="text-caption text-text-2">{keterangan}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="text-caption text-text-2">Ringkasan ini belum diteruskan otomatis; sampaikan ke koordinator.</p>
          </>
        )}
      </section>

      <div className="flex w-full flex-col gap-3">
        <Link href={jadwalHref({ tanggal, tab: "hari" })} className={buttonClasses("primary", true)}>
          Kembali ke Jadwal
        </Link>
        <Link href={`/database/lansia/${lansiaId}`} className={buttonClasses("secondary", true)}>
          Lihat Profil Lansia
        </Link>
      </div>
    </main>
  );
}
