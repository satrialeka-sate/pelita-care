"use client";

import { MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { AVATAR_COLOR } from "@/components/lansia/lansia-card";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { cn } from "@/components/ui/cn";
import { TextInput } from "@/components/ui/input";
import type { LansiaPilihan } from "@/lib/data/kunjungan";
import { initials } from "@/lib/format";
import type { Prioritas } from "@/lib/options";

const DEBOUNCE_MS = 300;

type Hasil = { status: "idle" } | { status: "ok"; items: LansiaPilihan[] } | { status: "error" };

function LansiaRow({ lansia }: { lansia: LansiaPilihan }) {
  const prioritas = lansia.prioritas as Prioritas;
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full text-label",
          AVATAR_COLOR[prioritas],
        )}
      >
        {initials(lansia.nama_lengkap)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1 text-left">
        <span className="truncate text-h3 text-navy">{lansia.nama_lengkap}</span>
        <span className="text-body-s text-text-2">{`${lansia.kode} · RT ${lansia.rt}`}</span>
        <BadgePrioritas prioritas={prioritas} />
      </span>
    </>
  );
}

type LansiaPickerProps = {
  selected: LansiaPilihan | null;
  onSelect: (lansia: LansiaPilihan | null) => void;
  cari: (text: string) => Promise<LansiaPilihan[]>;
  searchId: string;
  error?: string;
};

/** Search for a lansia, then show it as a selected card with "Ganti" (PRD 6.2, Figma 2.1). */
export function LansiaPicker({ selected, onSelect, cari, searchId, error }: LansiaPickerProps) {
  const [text, setText] = useState("");
  const [hasil, setHasil] = useState<Hasil>({ status: "idle" });

  useEffect(() => {
    const query = text.trim();
    if (selected || !query) return;
    let current = true;
    const timer = setTimeout(() => {
      cari(query).then(
        (items) => current && setHasil({ status: "ok", items }),
        () => current && setHasil({ status: "error" }),
      );
    }, DEBOUNCE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, selected, cari]);

  if (selected) {
    return (
      <div className="flex flex-col gap-3">
        <div
          data-testid="lansia-terpilih"
          className="flex items-center gap-3 rounded-2xl border border-primary bg-primary-soft p-3"
        >
          <LansiaRow lansia={selected} />
          <button
            type="button"
            onClick={() => {
              setText("");
              setHasil({ status: "idle" });
              onSelect(null);
            }}
            className="min-h-11 self-center px-2 text-body-s font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            Ganti
          </button>
        </div>
        {selected.patokan_rumah && (
          <p className="flex items-center gap-2 text-caption text-text-2">
            <MapPin aria-hidden className="size-4 shrink-0" />
            {`Patokan: ${selected.patokan_rumah}`}
          </p>
        )}
      </div>
    );
  }

  const showHasil = text.trim() !== "" && hasil.status !== "idle";
  return (
    <div className="flex flex-col gap-2">
      <TextInput
        id={searchId}
        type="search"
        label="Cari lansia"
        placeholder="Nama, kode, atau RT"
        autoComplete="off"
        maxLength={50}
        value={text}
        error={error}
        onChange={(e) => setText(e.target.value)}
      />
      {showHasil && hasil.status === "error" && (
        <p role="alert" className="text-body-s text-danger">
          Pencarian gagal. Coba lagi.
        </p>
      )}
      {showHasil && hasil.status === "ok" && hasil.items.length === 0 && (
        <p role="status" className="text-body-s text-text-2">
          Lansia tidak ditemukan.
        </p>
      )}
      {showHasil && hasil.status === "ok" && hasil.items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {hasil.items.map((lansia) => (
            <li key={lansia.id}>
              <button
                type="button"
                onClick={() => onSelect(lansia)}
                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-3 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <LansiaRow lansia={lansia} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
