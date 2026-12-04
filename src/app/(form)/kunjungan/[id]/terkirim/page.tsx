import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LaporanTerkirim } from "@/components/kunjungan/terkirim";
import { getLaporan } from "@/lib/data/laporan";
import { tindakLanjut } from "@/lib/laporan-schema";
import { getDb } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Laporan Terkirim · Pelita Care" };

type Props = PageProps<"/kunjungan/[id]/terkirim">;

// PRD 6.5. Shown after Kirim Laporan; no bottom navigation, like the form.
export default function TerkirimPage({ params }: Props) {
  return (
    <Suspense fallback={<main className="flex-1" aria-busy="true" />}>
      <Terkirim params={params} />
    </Suspense>
  );
}

async function Terkirim({ params }: { params: Props["params"] }) {
  const { id } = await params;
  const laporan = await getLaporan(getDb(), id);
  // Only a sent report has something to confirm.
  if (laporan?.status !== "selesai") notFound();
  return (
    <LaporanTerkirim
      relawan={laporan.relawan[0]}
      tanggal={laporan.tanggal}
      lansiaId={laporan.lansia.id}
      tindakLanjut={tindakLanjut(laporan)}
    />
  );
}
