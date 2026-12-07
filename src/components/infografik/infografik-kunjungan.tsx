"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import { LansiaAvatar } from "@/components/lansia/lansia-avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { LamaKunjunganItem } from "@/lib/data/infografik";
import { formatTanggal } from "@/lib/format";
import { lamaKategori, ringkasLama, type Lama } from "@/lib/lama-kunjungan";
import { BATAS_KUNJUNGAN, type Prioritas } from "@/lib/options";
import { DataKosong, Kartu } from "./infografik-lansia";

export type InfografikKunjunganProps = {
  /** Today in Jakarta, "2026-12-08". */
  tanggal: string;
  lansia: LamaKunjunganItem[];
};

const AWAL = 10;

// Literal class names so Tailwind can see them at build time.
const NADA: Record<Lama, { teks: string; pil: string; ikon: LucideIcon }> = {
  merah: { teks: "text-p1", pil: "bg-p1-bg text-p1", ikon: TriangleAlert },
  kuning: { teks: "text-p3", pil: "bg-p3-bg text-p3", ikon: Clock },
  hijau: { teks: "text-success", pil: "bg-success-bg text-success", ikon: Check },
};

const PIL: { lama: Lama; label: string }[] = [
  { lama: "merah", label: `> ${BATAS_KUNJUNGAN.merah} hari` },
  { lama: "kuning", label: `${BATAS_KUNJUNGAN.kuning}–${BATAS_KUNJUNGAN.merah} hari` },
  { lama: "hijau", label: `< ${BATAS_KUNJUNGAN.kuning} hari` },
];

const DOT: Record<Prioritas | "belum", string> = {
  P1: "bg-p1-fill",
  P2: "bg-p2-fill",
  P3: "bg-p3-fill",
  P4: "bg-p4-fill",
  belum: "bg-muted",
};

/** Infografik Kunjungan, card D (PRD Revisi 1 §7.6): who to visit first. */
export function InfografikKunjungan({ tanggal, lansia }: InfografikKunjunganProps) {
  const [semua, setSemua] = useState(false);
  const ringkas = ringkasLama(lansia);
  const tampil = semua ? lansia : lansia.slice(0, AWAL);

  return (
    <div className="flex flex-col gap-4 px-4">
      <p className="text-body-s text-text-2">Data per {formatTanggal(tanggal)}</p>
      {lansia.length === 0 ? (
        <DataKosong />
      ) : (
        <Kartu judul="Siapa yang perlu dikunjungi dulu?">
          <ul aria-label="Ringkasan lama tidak dikunjungi" className="flex flex-wrap gap-2">
            {PIL.map(({ lama, label }) => (
              <li key={lama} className={cn("rounded-full px-3 py-1 text-body-s font-bold", NADA[lama].pil)}>
                {`${label}: ${ringkas[lama]}`}
              </li>
            ))}
          </ul>
          <div className="flex flex-col">
            {tampil.map((l) => (
              <Baris key={l.id} lansia={l} />
            ))}
          </div>
          {!semua && lansia.length > AWAL && (
            <Button variant="secondary" onClick={() => setSemua(true)}>
              Lihat semua ({lansia.length})
            </Button>
          )}
        </Kartu>
      )}
    </div>
  );
}

function Baris({ lansia: l }: { lansia: LamaKunjunganItem }) {
  const lama = lamaKategori(l.hari);
  const Ikon = NADA[lama].ikon;
  return (
    <Link
      href={`/database/lansia/${l.id}`}
      className="flex min-h-16 items-center gap-3 border-b border-border/60 py-2 last:border-b-0"
    >
      <LansiaAvatar nama={l.nama_lengkap} prioritas={l.prioritas} fotoUrl={l.foto_url} size="sm" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body-l text-navy">{l.nama_lengkap}</span>
        <span className="flex items-center gap-1.5 text-body-s text-text-2">
          {l.rt ? `RT ${l.rt}` : "Tanpa RT"}
          <span aria-hidden>·</span>
          <span aria-hidden className={cn("size-2 rounded-full", DOT[l.prioritas ?? "belum"])} />
          {l.prioritas ?? "Belum dinilai"}
        </span>
      </span>
      <span data-lama={lama} className={cn("flex shrink-0 items-center gap-1 text-body-s font-bold", NADA[lama].teks)}>
        <Ikon aria-hidden className="size-4" />
        {l.hari === null ? "Belum pernah" : `${l.hari} hari`}
      </span>
    </Link>
  );
}
