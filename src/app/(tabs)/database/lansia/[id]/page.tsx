import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSectionCard } from "@/components/lansia/detail/detail-section-card";
import { KelengkapanCard } from "@/components/lansia/detail/kelengkapan-card";
import { NoteCard } from "@/components/lansia/detail/note-card";
import { PriorityCard } from "@/components/lansia/detail/priority-card";
import { ProfileCard } from "@/components/lansia/detail/profile-card";
import { GaleriCard, GaleriProvider, HeroFoto } from "@/components/lansia/galeri/galeri";
import { AppBar } from "@/components/ui/app-bar";
import { buttonClasses } from "@/components/ui/button";
import {
  fotoUtamaAction,
  hapusFotoAction,
  mintaUploadFotoAction,
  simpanFotoAction,
} from "@/app/(form)/database/lansia/actions";
import { getFotoUrl, getGaleri } from "@/lib/data/foto";
import { getLansiaDetail } from "@/lib/data/lansia";
import { formatTanggal, todayJakarta } from "@/lib/format";
import { buildDetailSections } from "@/lib/lansia-detail";
import { getDb } from "@/lib/supabase/server";

// Generic title: a person's name in the tab title would end up in history.
export const metadata: Metadata = { title: "Detail Lansia · Pelita Care" };

// PRD 5.4. Everything is rendered on the server; masked values are produced
// in buildDetailSections. Only the name, priority and signed photo URLs go to
// the gallery client components (Revisi 1 §6.4), never a path.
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
  // PRD 8.10: no consent, no photo. The profile photo is apart from the gallery (#122).
  const galeri = lansia.setuju_difoto ? await getGaleri(db, lansia.id) : { fotos: [] };
  const fotoProfil = lansia.setuju_difoto ? await getFotoUrl(db, lansia.foto_path) : null;

  return (
    <GaleriProvider
      lansiaId={lansia.id}
      nama={lansia.nama_lengkap}
      prioritas={lansia.prioritas}
      bolehFoto={lansia.setuju_difoto}
      today={todayJakarta()}
      fotoProfil={fotoProfil}
      galeri={galeri}
      actions={{
        minta: mintaUploadFotoAction,
        simpan: simpanFotoAction,
        hapus: hapusFotoAction,
        utama: fotoUtamaAction,
      }}
    >
      <div className="flex flex-col gap-4 px-4">
        <ProfileCard lansia={lansia} hero={<HeroFoto />} />
        <KelengkapanCard lansia={lansia} />
        <PriorityCard lansia={lansia} />
        {buildDetailSections(lansia).map((section) => (
          <DetailSectionCard key={section.id} section={section} />
        ))}
        <NoteCard note={lansia.catatan_terbatas} />
        <GaleriCard />
        <Link href={`/database/lansia/${lansia.id}/ubah`} className={buttonClasses("secondary", true)}>
          Perbarui Data
        </Link>
        <p className="text-center text-caption text-text-2">Terakhir diperbarui {formatTanggal(lansia.updated_at)}</p>
      </div>
    </GaleriProvider>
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
