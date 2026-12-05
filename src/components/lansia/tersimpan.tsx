import { useId } from "react";
import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { buttonClasses } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { cn } from "@/components/ui/cn";
import { initials, rtLabel } from "@/lib/format";
import type { IsianKurang } from "@/lib/kelengkapan";
import { avatarColor } from "./lansia-card";

export type LansiaRingkas = {
  id: string;
  nama_lengkap: string;
  nama_panggilan: string | null;
  rt: string | null;
  rw: string;
  prioritas: string | null;
  /** Empty fields (Revisi 1 §5.2); none means complete. */
  kurang: IsianKurang[];
};

/** Data Tersimpan (PRD 5.6, Figma 1.7): confirmation and next steps after saving. */
export function DataTersimpan({ lansia }: { lansia: LansiaRingkas }) {
  const cardId = useId();
  const sebutan = lansia.nama_panggilan || lansia.nama_lengkap;
  const belumLengkap = lansia.kurang.length > 0;
  const profil = `/database/lansia/${lansia.id}`;

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pt-16 pb-8">
      <div
        role="status"
        className="flex flex-col items-center gap-3 text-center"
      >
        <span
          aria-hidden
          className="flex size-28 items-center justify-center rounded-full bg-success-bg"
        >
          <span className="flex size-14 items-center justify-center rounded-full border-2 border-success text-success">
            <Check className="size-7" />
          </span>
        </span>
        <h1 className="text-h1 text-navy">
          {belumLengkap
            ? "Data tersimpan, belum lengkap"
            : "Data lansia tersimpan"}
        </h1>
        <p className="text-body text-text-2">Data {sebutan} sudah masuk.</p>
      </div>

      <section
        aria-labelledby={cardId}
        className="flex items-center gap-4 rounded-3xl bg-surface p-4 shadow-sm"
      >
        <span
          aria-hidden
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-full text-label",
            avatarColor(lansia.prioritas),
          )}
        >
          {initials(lansia.nama_lengkap)}
        </span>
        <div className="flex min-w-0 flex-col items-start gap-1">
          <h2 id={cardId} className="w-full truncate text-h3 text-navy">
            {lansia.nama_lengkap}
          </h2>
          <p className="text-body-s text-text-2">
            {rtLabel(lansia.rt)} · RW {lansia.rw}
          </p>
          <BadgePrioritas prioritas={lansia.prioritas} />
        </div>
      </section>

      {lansia.prioritas === "P1" && (
        <Callout tone="warning" icon={Clock} title="Langkah berikutnya">
          Jadwalkan kunjungan dalam 1–2 hari.
        </Callout>
      )}

      {belumLengkap ? (
        <>
          <section className="flex flex-col gap-2 rounded-3xl border border-p3 bg-p3-bg p-4">
            <p className="text-body-s font-bold text-p3">
              Masih kosong, bisa dilengkapi nanti:
            </p>
            <ul
              aria-label="Isian yang masih kosong"
              className="list-disc pl-5 text-body-s text-text"
            >
              {lansia.kurang.map(({ label }) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          </section>
          <div className="flex flex-col gap-3">
            <Link
              href={`${profil}/ubah?langkah=${lansia.kurang[0].langkah}`}
              className={buttonClasses("primary", true)}
            >
              Lengkapi Sekarang
            </Link>
            <Link href={profil} className={buttonClasses("secondary", true)}>
              Nanti Saja
            </Link>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <Link
            href={`/kunjungan/baru?lansia=${lansia.id}`}
            className={buttonClasses("primary", true)}
          >
            Jadwalkan Kunjungan
          </Link>
          <Link href={profil} className={buttonClasses("secondary", true)}>
            Lihat Profil Lansia
          </Link>
          <Link
            href="/database/lansia"
            className={buttonClasses("ghost", true)}
          >
            Kembali ke Daftar
          </Link>
        </div>
      )}
    </main>
  );
}
