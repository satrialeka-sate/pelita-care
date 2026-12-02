import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { JadwalCard } from "@/components/kunjungan/jadwal-card";
import { JadwalTabs } from "@/components/kunjungan/jadwal-tabs";
import { WeekStrip } from "@/components/kunjungan/week-strip";
import { AppBar } from "@/components/ui/app-bar";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { countJadwal, getJadwal, getTanggalBerkunjung } from "@/lib/data/kunjungan";
import { todayJakarta } from "@/lib/format";
import { mingguDari, parseJadwalQuery } from "@/lib/jadwal-query";
import { getDb } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Jadwal Kunjungan · Pelita Care" };

type Props = PageProps<"/kunjungan/jadwal">;

// PRD 6.3. Day and tab live in the URL, so the schedule is rendered on the server.
export default function JadwalPage({ searchParams }: Props) {
  return (
    <main className="flex flex-1 flex-col pb-28">
      <AppBar title="Jadwal Kunjungan" backHref="/kunjungan" />
      <Suspense fallback={<JadwalSkeleton />}>
        <JadwalSection searchParams={searchParams} />
      </Suspense>
      <Link
        href="/kunjungan/baru"
        className={cn(
          buttonClasses("primary"),
          "fixed right-[max(16px,calc(50vw-224px))] bottom-28 z-10 rounded-full px-6",
        )}
      >
        <Plus aria-hidden className="size-5" />
        Jadwal Baru
      </Link>
    </main>
  );
}

async function JadwalSection({ searchParams }: { searchParams: Props["searchParams"] }) {
  await connection(); // "today" must be computed per request
  const today = todayJakarta();
  const query = parseJadwalQuery(await searchParams, today);
  const minggu = mingguDari(query.tanggal);
  const db = getDb();
  const [items, hari, terlambat, adaKunjungan] = await Promise.all([
    getJadwal(db, query, today),
    countJadwal(db, { ...query, tab: "hari" }, today),
    countJadwal(db, { ...query, tab: "terlambat" }, today),
    getTanggalBerkunjung(db, minggu[0], minggu[6]),
  ]);

  return (
    <div className="flex flex-col gap-4 px-4">
      <WeekStrip query={query} adaKunjungan={adaKunjungan} />
      <JadwalTabs query={query} today={today} counts={{ hari, terlambat }} />
      {items.length === 0 ? (
        <p className="rounded-3xl bg-surface p-6 text-center text-body text-text-2">
          {query.tab === "hari" ? "Tidak ada kunjungan di hari ini." : "Tidak ada kunjungan."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <JadwalCard item={item} today={today} showTanggal={query.tab !== "hari"} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function JadwalSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-4" aria-busy="true" aria-label="Memuat jadwal kunjungan">
      <div className="h-28 animate-pulse rounded-2xl bg-surface" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="h-40 animate-pulse rounded-3xl bg-surface" />
      ))}
    </div>
  );
}
