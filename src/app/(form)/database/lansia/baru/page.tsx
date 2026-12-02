import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { LansiaForm } from "@/components/lansia/form/lansia-form";
import { getActiveRelawan } from "@/lib/data/relawan";
import { todayJakarta } from "@/lib/format";
import { emptyDraft } from "@/lib/lansia-schema";
import { getDb } from "@/lib/supabase/server";
import { simpanLansiaAction } from "../actions";
import { FormSkeleton } from "../form-skeleton";

export const metadata: Metadata = { title: "Tambah Data Lansia · Pelita Care" };

// PRD 5.5. Full-screen form: no bottom navigation, the ActionBar takes its place.
export default function TambahLansiaPage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <TambahForm />
    </Suspense>
  );
}

async function TambahForm() {
  await connection(); // "today" must be computed per request
  const today = todayJakarta();
  const relawan = await getActiveRelawan(getDb());
  return (
    <LansiaForm
      today={today}
      initialDraft={emptyDraft(today)}
      relawan={relawan}
      cancelHref="/database/lansia"
      action={simpanLansiaAction}
    />
  );
}
