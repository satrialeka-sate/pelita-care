import { useId } from "react";
import { Camera } from "lucide-react";
import { formatTanggal } from "@/lib/format";
import { SectionHeader } from "./detail-section-card";

type PhotoCardProps = { url: string | null; tanggal: string | null; nama: string };

/** Foto Terakhir: optional photo from a short-lived signed URL (PRD 9). */
export function PhotoCard({ url, tanggal, nama }: PhotoCardProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-3xl bg-surface p-4 shadow-sm">
      <SectionHeader id={headingId} icon={Camera} title="Foto Terakhir" subtitle="Opsional" />
      {url ? (
        <div className="mt-3 flex items-center gap-4">
          {/* Signed URL expires in 10 minutes, so it bypasses the image optimizer cache. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={`Foto ${nama}`} className="size-24 rounded-xl object-cover" />
          <p className="text-body-s font-bold text-navy">Tanggal foto: {formatTanggal(tanggal)}</p>
        </div>
      ) : (
        <p className="mt-3 text-body text-text-2">Belum ada foto</p>
      )}
    </section>
  );
}
