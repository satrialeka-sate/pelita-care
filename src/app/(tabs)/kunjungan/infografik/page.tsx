import type { Metadata } from "next";
import { Suspense } from "react";
import { InfografikKunjungan } from "@/components/infografik/infografik-kunjungan";
import { AppBar } from "@/components/ui/app-bar";
import { getLamaKunjungan } from "@/lib/data/infografik";
import { todayJakarta } from "@/lib/format";
import { getDb } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Infografik Kunjungan · Pelita Care" };

// PRD Revisi 1 §7.6: who has waited longest for a visit, read at request time.
export default function InfografikKunjunganPage() {
  return (
    <main className="flex flex-1 flex-col pb-8">
      <AppBar title="Infografik Kunjungan" backHref="/kunjungan" />
      <Suspense fallback={<p className="px-4 text-body-s text-text-2">Memuat data…</p>}>
        <InfografikKunjunganContent />
      </Suspense>
    </main>
  );
}

async function InfografikKunjunganContent() {
  const lansia = await getLamaKunjungan(getDb());
  return <InfografikKunjungan tanggal={todayJakarta()} lansia={lansia} />;
}
