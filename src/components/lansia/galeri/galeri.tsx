"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Images, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import type { Galeri, GaleriFoto } from "@/lib/data/foto";
import { formatTanggal, initials } from "@/lib/format";
import { SectionHeader } from "../detail/detail-section-card";
import { avatarColor } from "../lansia-avatar";
import { FotoViewer } from "./foto-viewer";
import { Ctx, GALERI_MAX, useGaleri, type GaleriActions, type GaleriContext } from "./galeri-context";
import { TambahFoto } from "./tambah-foto";

type GaleriProviderProps = {
  lansiaId: string;
  nama: string;
  prioritas: string | null;
  /** setuju_difoto (PRD 8.10): no consent, no photo from anywhere. */
  bolehFoto: boolean;
  today: string;
  galeri: Galeri;
  actions: GaleriActions;
  children: ReactNode;
};

/**
 * State shared by the detail hero and the Foto card (Revisi 1 §3.2, §6.4):
 * the photos, the open viewer and the add flow.
 */
export function GaleriProvider({ galeri, actions, children, ...lansia }: GaleriProviderProps) {
  const router = useRouter();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const fotos = useMemo(() => galeri.fotos.filter((f) => !hidden.has(f.id)), [galeri.fotos, hidden]);
  const [loaded, setUtama] = useState<ReadonlyMap<string, string>>(new Map());
  // The hero's main photo comes with every server render, also after a refresh.
  const utama = useMemo(() => {
    const hero = galeri.fotos[0];
    return hero && galeri.heroUrl ? new Map(loaded).set(hero.id, galeri.heroUrl) : loaded;
  }, [galeri.fotos, galeri.heroUrl, loaded]);
  const requested = useRef(new Set<string>());
  const [index, setIndex] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  const muatUtama = useCallback(
    (foto: GaleriFoto) => {
      if (utama.has(foto.id) || requested.current.has(foto.id)) return;
      requested.current.add(foto.id);
      void actions.utama(foto.id).then((url) => {
        if (url) setUtama((m) => new Map(m).set(foto.id, url));
      });
    },
    [actions, utama],
  );

  // The phone's Back button closes the viewer instead of leaving the page.
  const viewerOpen = index !== null;
  useEffect(() => {
    if (!viewerOpen) return;
    const onPop = () => setIndex(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [viewerOpen]);

  const value: GaleriContext = {
    ...lansia,
    actions,
    fotos,
    utama,
    muatUtama,
    buka: (i) => {
      history.pushState({ galeri: true }, "");
      setIndex(i);
    },
    tambah: () => setAdding(true),
    terhapus: (fotoId) => {
      setHidden((s) => new Set(s).add(fotoId));
      router.refresh();
    },
  };

  return (
    <Ctx value={value}>
      {children}
      {index !== null && <FotoViewer index={index} setIndex={setIndex} close={() => history.back()} />}
      {adding && (
        <TambahFoto
          onDone={() => {
            setAdding(false);
            router.refresh();
          }}
          onBatal={() => setAdding(false)}
        />
      )}
    </Ctx>
  );
}

export type { GaleriActions };

/** Photo hero at the top of the profile card (Revisi 1 §3.2). */
export function HeroFoto() {
  const { fotos, utama, nama, prioritas, bolehFoto, buka, tambah } = useGaleri();
  const terbaru = fotos[0];

  if (terbaru) {
    const src = utama.get(terbaru.id) ?? terbaru.thumbUrl;
    return (
      <div data-testid="hero-foto" className="relative">
        {/* Signed, short-lived Storage URL: nothing for the image optimizer to cache. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src ?? undefined}
          alt={`Foto ${nama}`}
          className="aspect-[4/3] w-full rounded-2xl bg-input object-cover"
        />
        <button
          type="button"
          aria-label={`Buka foto ${nama}`}
          onClick={() => buka(0)}
          className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <span className="pointer-events-none absolute right-2 bottom-2 rounded-lg bg-black/55 px-2 py-1 text-caption text-white">
          Foto {formatTanggal(terbaru.tanggal)}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="hero-foto"
      className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-2xl bg-bg"
    >
      <span
        aria-hidden
        className={cn("flex size-24 items-center justify-center rounded-2xl text-h1", avatarColor(prioritas))}
      >
        {initials(nama)}
      </span>
      <p className="text-body-s text-text-2">{bolehFoto ? "Belum ada foto" : "Belum ada izin foto"}</p>
      {bolehFoto && (
        <Button variant="soft" className="min-h-11 px-4" onClick={tambah}>
          Tambah Foto
        </Button>
      )}
    </div>
  );
}

/** Foto card: the gallery, newest top left (Revisi 1 §6.4). */
export function GaleriCard() {
  const { fotos, bolehFoto, buka, tambah } = useGaleri();
  const headingId = useId();
  const penuh = fotos.length >= GALERI_MAX;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-3xl bg-surface p-4 shadow-sm">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <SectionHeader id={headingId} icon={Images} title="Foto" subtitle="Opsional · terbaru di depan" />
        </div>
        <span className="pt-1 text-label text-text-2">
          {fotos.length}/{GALERI_MAX}
        </span>
        {penuh && bolehFoto && (
          <Button variant="soft" className="min-h-11 gap-1 px-3" onClick={tambah}>
            <Plus aria-hidden className="size-4" />
            Tambah
          </Button>
        )}
      </div>

      {fotos.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body text-text-2">{bolehFoto ? "Belum ada foto" : "Belum ada izin foto"}</p>
          {bolehFoto && (
            <Button variant="soft" className="min-h-11 px-4" onClick={tambah}>
              Tambah Foto
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1">
          {fotos.map((foto, i) => (
            <FotoTile key={foto.id} foto={foto} onClick={() => buka(i)} />
          ))}
          {!penuh && bolehFoto && (
            <button
              type="button"
              onClick={tambah}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-primary text-label text-primary focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Plus aria-hidden className="size-6" />
              Tambah
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function FotoTile({ foto, onClick }: { foto: GaleriFoto; onClick: () => void }) {
  const tanggal = formatTanggal(foto.tanggal);
  return (
    <button
      type="button"
      aria-label={`Buka foto ${tanggal}${foto.kunjunganTanggal ? ", dari kunjungan" : ""}`}
      onClick={onClick}
      className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={foto.thumbUrl ?? undefined}
        alt=""
        loading="lazy"
        decoding="async"
        className="aspect-square w-full rounded-lg bg-input object-cover"
      />
      {foto.kunjunganTanggal && (
        <span aria-hidden className="absolute top-1 right-1 rounded-md bg-surface/90 p-0.5 text-primary">
          <ClipboardCheck className="size-4" />
        </span>
      )}
    </button>
  );
}
