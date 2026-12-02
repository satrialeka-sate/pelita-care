import { useId } from "react";
import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { buttonClasses } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { cn } from "@/components/ui/cn";
import { initials } from "@/lib/format";
import type { Prioritas } from "@/lib/options";
import { AVATAR_COLOR } from "./lansia-card";

export type LansiaRingkas = {
  id: string;
  nama_lengkap: string;
  nama_panggilan: string | null;
  rt: string;
  rw: string;
  prioritas: string;
};

/** Data Tersimpan (PRD 5.6, Figma 1.7): confirmation and next steps after saving. */
export function DataTersimpan({ lansia }: { lansia: LansiaRingkas }) {
  const cardId = useId();
  const prioritas = lansia.prioritas as Prioritas;
  const sebutan = lansia.nama_panggilan || lansia.nama_lengkap;

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pt-16 pb-8">
      <div role="status" className="flex flex-col items-center gap-3 text-center">
        <span aria-hidden className="flex size-28 items-center justify-center rounded-full bg-success-bg">
          <span className="flex size-14 items-center justify-center rounded-full border-2 border-success text-success">
            <Check className="size-7" />
          </span>
        </span>
        <h1 className="text-h1 text-navy">Data lansia tersimpan</h1>
        <p className="text-body text-text-2">Data {sebutan} sudah masuk.</p>
      </div>

      <section aria-labelledby={cardId} className="flex items-center gap-4 rounded-3xl bg-surface p-4 shadow-sm">
        <span
          aria-hidden
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-full text-label",
            AVATAR_COLOR[prioritas],
          )}
        >
          {initials(lansia.nama_lengkap)}
        </span>
        <div className="flex min-w-0 flex-col items-start gap-1">
          <h2 id={cardId} className="w-full truncate text-h3 text-navy">
            {lansia.nama_lengkap}
          </h2>
          <p className="text-body-s text-text-2">
            RT {lansia.rt} · RW {lansia.rw}
          </p>
          <BadgePrioritas prioritas={prioritas} />
        </div>
      </section>

      {prioritas === "P1" && (
        <Callout tone="warning" icon={Clock} title="Langkah berikutnya">
          Jadwalkan kunjungan dalam 1–2 hari.
        </Callout>
      )}

      <div className="flex flex-col gap-3">
        <Link href={`/kunjungan/baru?lansia=${lansia.id}`} className={buttonClasses("primary", true)}>
          Jadwalkan Kunjungan
        </Link>
        <Link href={`/database/lansia/${lansia.id}`} className={buttonClasses("secondary", true)}>
          Lihat Profil Lansia
        </Link>
        <Link href="/database/lansia" className={buttonClasses("ghost", true)}>
          Kembali ke Daftar
        </Link>
      </div>
    </main>
  );
}
