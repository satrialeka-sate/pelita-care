import type { Metadata } from "next";
import { Suspense } from "react";
import { InfografikLansia } from "@/components/infografik/infografik-lansia";
import { AppBar } from "@/components/ui/app-bar";
import { getInfografikLansia } from "@/lib/data/infografik";
import { todayJakarta } from "@/lib/format";
import { buildBarisRt, buildJenisKelamin, buildPrioritas, buildUsia, buildUsiaRt } from "@/lib/infografik";
import { getDb } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Infografik Data Lansia · Pelita Care" };

// PRD Revisi 1 §7: counts are read at request time from aggregate views; no
// names, addresses or house locations reach the page.
export default function InfografikPage() {
  return (
    <main className="flex flex-1 flex-col pb-8">
      <AppBar title="Infografik Data Lansia" backHref="/database" />
      <Suspense fallback={<p className="px-4 text-body-s text-text-2">Memuat data…</p>}>
        <InfografikContent />
      </Suspense>
    </main>
  );
}

async function InfografikContent() {
  const { ringkasan, sebaran, kebutuhan, demografi, usiaRt } = await getInfografikLansia(getDb());
  return (
    <InfografikLansia
      tanggal={todayJakarta()}
      ringkasan={ringkasan}
      prioritas={buildPrioritas(sebaran)}
      sebaranRt={buildBarisRt(sebaran)}
      usia={buildUsia(demografi)}
      jenisKelamin={buildJenisKelamin(demografi)}
      usiaRt={buildUsiaRt(usiaRt)}
      kebutuhan={kebutuhan}
    />
  );
}
