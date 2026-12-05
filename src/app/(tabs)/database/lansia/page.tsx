import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { EmptyState } from "@/components/lansia/empty-state";
import { FilterChips } from "@/components/lansia/filter-chips";
import { LansiaCard } from "@/components/lansia/lansia-card";
import { RtSelect } from "@/components/lansia/rt-select";
import { SearchPill } from "@/components/lansia/search-pill";
import { AppBar } from "@/components/ui/app-bar";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { countActiveByPrioritas, countBelumLengkap, getLansiaList } from "@/lib/data/lansia";
import { parseLansiaQuery } from "@/lib/lansia-query";
import { getDb } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil Lansia · Pelita Care" };

// PRD 5.3. Filters live in the URL, so the list is rendered on the server.
export default function ProfilLansiaPage({ searchParams }: PageProps<"/database/lansia">) {
  return (
    <main className="flex flex-1 flex-col pb-28">
      <AppBar title="Profil Lansia" backHref="/database" />
      <Suspense fallback={<ListSkeleton />}>
        <LansiaListSection searchParams={searchParams} />
      </Suspense>
      <Link
        href="/database/lansia/baru"
        className={cn(
          buttonClasses("primary"),
          "fixed right-[max(16px,calc(50vw-224px))] bottom-28 z-10 rounded-full px-6",
        )}
      >
        <Plus aria-hidden className="size-5" />
        Tambah Lansia
      </Link>
    </main>
  );
}

async function LansiaListSection({ searchParams }: { searchParams: PageProps<"/database/lansia">["searchParams"] }) {
  const filter = parseLansiaQuery(await searchParams);
  const db = getDb();
  const [lansia, perPrioritas, belum] = await Promise.all([
    getLansiaList(db, filter),
    countActiveByPrioritas(db),
    countBelumLengkap(db),
  ]);
  const counts = { ...perPrioritas, belum };
  const filtered = Boolean(filter.search || filter.prioritas || filter.rt || filter.belumLengkap);

  return (
    <div className="flex flex-col gap-4 px-4">
      <SearchPill filter={filter} />
      <div className="flex flex-wrap gap-2" aria-label="Filter prioritas, kelengkapan, dan RT">
        <FilterChips filter={filter} counts={counts} />
        <RtSelect filter={filter} />
      </div>
      <p className="text-body-s text-text-2">
        <span className="font-bold text-navy">{lansia.length} lansia</span> · urut prioritas
      </p>
      {lansia.length === 0 ? (
        <EmptyState filtered={filtered} />
      ) : (
        <ul className="flex flex-col gap-3">
          {lansia.map((item) => (
            <li key={item.id}>
              <LansiaCard lansia={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-4" aria-busy="true" aria-label="Memuat daftar lansia">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface" />
      ))}
    </div>
  );
}
