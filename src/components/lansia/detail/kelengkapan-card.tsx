import Link from "next/link";
import { useId } from "react";
import { ChevronRight, CircleAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import type { LansiaDetail } from "@/lib/data/lansia";
import { cekKelengkapan } from "@/lib/kelengkapan";

const LANGKAH_PERSETUJUAN = 8;

/**
 * Yellow box under the profile (Revisi 1 §5.5): the empty fields of §5.2,
 * each opening its step in the edit form, and a note while consent to be
 * recorded is missing (not counted as an empty field). Nothing when both
 * are fine.
 */
export function KelengkapanCard({ lansia }: { lansia: LansiaDetail }) {
  const headingId = useId();
  const { lengkap, kurang } = cekKelengkapan({ ...lansia, ada_kontak_1: lansia.kontak.some((k) => k.urutan === 1) });
  const tanpaPersetujuan = !lansia.setuju_didata;
  if (lengkap && !tanpaPersetujuan) return null;

  const ubah = (langkah: number) => `/database/lansia/${lansia.id}/ubah?langkah=${langkah}`;
  const title = lengkap ? "Persetujuan didata belum dicatat" : `Data belum lengkap · ${kurang.length} isian kosong`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-3xl border border-p3 bg-p3-bg p-4">
      <h2 id={headingId} className="flex items-start gap-2 text-h3 text-p3">
        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
        {title}
      </h2>
      {!lengkap && (
        <>
          <ul className="flex flex-col divide-y divide-p3/20">
            {kurang.map(({ label, langkah }) => (
              <li key={label}>
                <Link href={ubah(langkah)} className="flex items-center justify-between gap-2 py-2 text-body-s text-text">
                  {label}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-text-2" />
                </Link>
              </li>
            ))}
          </ul>
          {tanpaPersetujuan && (
            <Link href={ubah(LANGKAH_PERSETUJUAN)} className="text-body-s font-bold text-p3 underline">
              Persetujuan didata belum dicatat
            </Link>
          )}
          <Link href={ubah(kurang[0].langkah)} className={buttonClasses("primary", true)}>
            Lengkapi Data
          </Link>
        </>
      )}
      {lengkap && (
        <Link href={ubah(LANGKAH_PERSETUJUAN)} className={buttonClasses("secondary", true)}>
          Catat Persetujuan
        </Link>
      )}
    </section>
  );
}
