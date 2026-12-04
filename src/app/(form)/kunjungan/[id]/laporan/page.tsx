import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LaporanForm } from "@/components/kunjungan/laporan-form";
import { getLaporan } from "@/lib/data/laporan";
import { getDb } from "@/lib/supabase/server";
import { FormSkeleton } from "../../../database/lansia/form-skeleton";
import { mintaUploadFotoKunjunganAction, simpanFotoKunjunganAction, simpanLaporanAction } from "../../actions";

// Generic title: a person's name in the tab title would end up in history.
export const metadata: Metadata = { title: "Laporan Kunjungan · Pelita Care" };

type Props = PageProps<"/kunjungan/[id]/laporan">;

// PRD 6.4. Full-screen form; a sent report opens read-only.
export default function LaporanPage({ params }: Props) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Laporan params={params} />
    </Suspense>
  );
}

async function Laporan({ params }: { params: Props["params"] }) {
  const { id } = await params;
  const laporan = await getLaporan(getDb(), id);
  if (!laporan) notFound();
  return (
    <LaporanForm
      // A fresh key per request so a revisit never resumes a finished save (Next Activity).
      key={randomUUID()}
      laporan={laporan}
      action={simpanLaporanAction}
      fotoActions={{ minta: mintaUploadFotoKunjunganAction, simpan: simpanFotoKunjunganAction }}
    />
  );
}
