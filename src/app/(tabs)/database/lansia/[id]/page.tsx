import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSectionCard } from "@/components/lansia/detail/detail-section-card";
import { KelengkapanCard } from "@/components/lansia/detail/kelengkapan-card";
import { NoteCard } from "@/components/lansia/detail/note-card";
import { PhotoCard } from "@/components/lansia/detail/photo-card";
import { PriorityCard } from "@/components/lansia/detail/priority-card";
import { ProfileCard } from "@/components/lansia/detail/profile-card";
import { AppBar } from "@/components/ui/app-bar";
import { buttonClasses } from "@/components/ui/button";
import { getFotoUrl } from "@/lib/data/foto";
import { getLansiaDetail } from "@/lib/data/lansia";
import { formatTanggal } from "@/lib/format";
import { buildDetailSections } from "@/lib/lansia-detail";
import { getDb } from "@/lib/supabase/server";

// Generic title: a person's name in the tab title would end up in history.
export const metadata: Metadata = { title: "Detail Lansia · Pelita Care" };

// PRD 5.4. Everything is rendered on the server; masked values are produced
// in buildDetailSections, and no lansia data is passed to client components.
export default function DetailLansiaPage({ params }: PageProps<"/database/lansia/[id]">) {
  return (
    <main className="flex flex-1 flex-col pb-8">
      <AppBar title="Detail Lansia" backHref="/database/lansia" />
      <Suspense fallback={<DetailSkeleton />}>
        <DetailContent params={params} />
      </Suspense>
    </main>
  );
}

async function DetailContent({ params }: { params: PageProps<"/database/lansia/[id]">["params"] }) {
  const { id } = await params;
  const db = getDb();
  const lansia = await getLansiaDetail(db, id);
  if (!lansia) notFound();
  const fotoUrl = await getFotoUrl(db, lansia.foto_path);

  return (
    <div className="flex flex-col gap-4 px-4">
      <ProfileCard lansia={lansia} />
      <KelengkapanCard lansia={lansia} />
      <PriorityCard lansia={lansia} />
      {buildDetailSections(lansia).map((section) => (
        <DetailSectionCard key={section.id} section={section} />
      ))}
      <NoteCard note={lansia.catatan_terbatas} />
      <PhotoCard url={fotoUrl} tanggal={lansia.tanggal_foto} nama={lansia.nama_lengkap} />
      <Link href={`/database/lansia/${lansia.id}/ubah`} className={buttonClasses("secondary", true)}>
        Perbarui Data
      </Link>
      <p className="text-center text-caption text-text-2">Terakhir diperbarui {formatTanggal(lansia.updated_at)}</p>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-4" aria-busy="true" aria-label="Memuat detail lansia">
      <div className="h-80 animate-pulse rounded-3xl bg-surface" />
      <div className="h-48 animate-pulse rounded-3xl bg-surface" />
    </div>
  );
}
