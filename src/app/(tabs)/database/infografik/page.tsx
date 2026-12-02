import type { Metadata } from "next";
import { Suspense } from "react";
import { PetaSebaran } from "@/components/infografik/peta-sebaran";
import { AppBar } from "@/components/ui/app-bar";
import { getSebaranRt } from "@/lib/data/sebaran";
import { buildSebaran } from "@/lib/sebaran";
import { getDb } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Infografik Data Lansia · Pelita Care" };

// PRD 5.7: temporary infographic. Counts are read at request time from the
// aggregate view; no names, addresses or house locations reach the page.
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
  const rows = await getSebaranRt(getDb());
  return <PetaSebaran data={buildSebaran(rows)} />;
}
