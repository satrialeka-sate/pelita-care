import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { JadwalForm } from "@/components/kunjungan/jadwal-form";
import { getLansiaPilihan } from "@/lib/data/kunjungan";
import { getActiveRelawan } from "@/lib/data/relawan";
import { todayJakarta } from "@/lib/format";
import { getDb } from "@/lib/supabase/server";
import { FormSkeleton } from "../../database/lansia/form-skeleton";
import { cariLansiaAction, simpanJadwalAction } from "../actions";

export const metadata: Metadata = { title: "Jadwal Kunjungan Baru · Pelita Care" };

type Props = { searchParams: Promise<{ lansia?: string | string[] }> };

// PRD 6.2. Full-screen form: the ActionBar takes the place of the bottom navigation.
export default function JadwalBaruPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Form searchParams={searchParams} />
    </Suspense>
  );
}

async function Form({ searchParams }: Props) {
  await connection(); // "today" must be computed per request
  const { lansia: id } = await searchParams;
  const db = getDb();
  const [lansia, relawan] = await Promise.all([
    typeof id === "string" ? getLansiaPilihan(db, id) : null,
    getActiveRelawan(db),
  ]);
  return (
    <JadwalForm
      // A fresh key per request so a revisit never resumes a finished save (Next Activity).
      key={randomUUID()}
      today={todayJakarta()}
      relawan={relawan}
      initialLansia={lansia}
      action={simpanJadwalAction}
      cari={cariLansiaAction}
    />
  );
}
