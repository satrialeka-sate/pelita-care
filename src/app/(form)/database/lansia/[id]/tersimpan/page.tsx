import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DataTersimpan } from "@/components/lansia/tersimpan";
import { getLansiaRingkas } from "@/lib/data/lansia";
import { getDb } from "@/lib/supabase/server";

// Generic title: a person's name in the tab title would end up in history.
export const metadata: Metadata = { title: "Data Tersimpan · Pelita Care" };

// PRD 5.6. Shown after Simpan Data; no bottom navigation, like the form.
export default function TersimpanPage({ params }: PageProps<"/database/lansia/[id]/tersimpan">) {
  return (
    <Suspense fallback={<main className="flex-1" aria-busy="true" />}>
      <Tersimpan params={params} />
    </Suspense>
  );
}

async function Tersimpan({ params }: { params: PageProps<"/database/lansia/[id]/tersimpan">["params"] }) {
  const { id } = await params;
  const lansia = await getLansiaRingkas(getDb(), id);
  if (!lansia) notFound();
  return <DataTersimpan lansia={lansia} />;
}
