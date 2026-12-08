import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LansiaForm } from "@/components/lansia/form/lansia-form";
import { getLansiaDetail } from "@/lib/data/lansia";
import { getActiveRelawan } from "@/lib/data/relawan";
import { todayJakarta } from "@/lib/format";
import { draftFromDetail } from "@/lib/lansia-draft";
import { parseLangkah } from "@/lib/lansia-schema";
import { getDb } from "@/lib/supabase/server";
import { mintaUploadFotoProfilAction, simpanFotoProfilAction, simpanLansiaAction } from "../../actions";
import { FormSkeleton } from "../../form-skeleton";

// Generic title: a person's name in the tab title would end up in history.
export const metadata: Metadata = { title: "Ubah Data Lansia · Pelita Care" };

type Props = PageProps<"/database/lansia/[id]/ubah">;

export default function UbahLansiaPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <UbahForm params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function UbahForm({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  const [{ id }, { langkah }] = await Promise.all([params, searchParams]);
  const db = getDb();
  const [lansia, relawan] = await Promise.all([getLansiaDetail(db, id), getActiveRelawan(db)]);
  if (!lansia) notFound();

  // Keep a PIC who has since become inactive selectable, so saving does not drop them.
  const pic = lansia.pic_relawan_id;
  const options =
    pic && !relawan.some((r) => r.id === pic)
      ? [...relawan, { id: pic, nama: `${lansia.picNama ?? "Relawan"} (nonaktif)` }]
      : relawan;

  // Editing needs the real values (full NIK and phone numbers) in the form,
  // unlike the masked detail page. Fase 1 holds fictitious data only; RBAC
  // will limit who can open this page (PRD 9).
  return (
    <LansiaForm
      // Next keeps visited routes alive (Activity); a fresh key per request
      // remounts the form so a new visit never resumes a finished save.
      key={randomUUID()}
      id={lansia.id}
      today={todayJakarta()}
      initialDraft={draftFromDetail(lansia)}
      relawan={options}
      cancelHref={`/database/lansia/${lansia.id}`}
      action={simpanLansiaAction}
      fotoActions={{ minta: mintaUploadFotoProfilAction, simpan: simpanFotoProfilAction }}
      adaFoto={Boolean(lansia.foto_path)}
      initialStep={parseLangkah(langkah)}
    />
  );
}
