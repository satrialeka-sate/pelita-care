"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDialog } from "@/components/ui/use-dialog";
import { formatTanggal } from "@/lib/format";
import { useGaleri } from "./galeri-context";

const SWIPE_PX = 50;
const DELETE_FAILED = "Foto tidak dapat dihapus.";
const ICON_BUTTON =
  "flex size-11 items-center justify-center rounded-full text-white disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-white";

type FotoViewerProps = {
  index: number;
  setIndex: (index: number) => void;
  /** Steps back in history; the popstate listener then closes the viewer. */
  close: () => void;
};

/**
 * Full-screen photo viewer (Revisi 1 §6.4): main photo, position and date,
 * arrows and swipe, delete with confirmation. Only the open photo and its
 * neighbours are signed.
 */
export function FotoViewer({ index, setIndex, close }: FotoViewerProps) {
  const { fotos, utama, muatUtama, nama, actions, terhapus } = useGaleri();
  const ref = useRef<HTMLDivElement>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startX = useRef(0);
  useDialog(ref, close, !konfirmasi);

  const foto = fotos[index];
  const neighbours = [fotos[index - 1], foto, fotos[index + 1]];
  useEffect(() => {
    for (const f of neighbours) if (f) muatUtama(f);
  });

  // Briefly gone after deleting the last photo, until the viewer closes.
  if (!foto) return null;

  const ke = (target: number) => {
    if (target < 0 || target >= fotos.length) return;
    setError(null);
    setIndex(target);
  };

  const hapus = async () => {
    setKonfirmasi(false);
    let result: { ok: true } | { ok: false; error: string };
    try {
      result = await actions.hapus(foto.id);
    } catch {
      result = { ok: false, error: DELETE_FAILED };
    }
    if (!result.ok) return setError(result.error);
    const sisa = fotos.length - 1;
    terhapus(foto.id);
    if (sisa === 0) close();
    else if (index >= sisa) setIndex(sisa - 1);
  };

  const tanggal = formatTanggal(foto.tanggal);
  const src = utama.get(foto.id);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${index + 1} / ${fotos.length}`}
      className="fixed inset-0 z-40 flex flex-col bg-text text-white"
    >
      <div className="flex items-start gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="min-w-0 flex-1">
          <p className="text-h3">
            {index + 1} / {fotos.length}
          </p>
          <p className="text-body-s text-white/80">{tanggal}</p>
          {foto.kunjunganTanggal && (
            <p className="text-caption text-white/70">Dari kunjungan {formatTanggal(foto.kunjunganTanggal)}</p>
          )}
        </div>
        <button type="button" aria-label="Tutup" onClick={close} className={ICON_BUTTON}>
          <X aria-hidden className="size-6" />
        </button>
      </div>

      <div
        data-testid="viewer-stage"
        className="relative flex min-h-0 flex-1 items-center justify-center px-2"
        onTouchStart={(e) => {
          startX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - startX.current;
          if (dx <= -SWIPE_PX) ke(index + 1);
          if (dx >= SWIPE_PX) ke(index - 1);
        }}
      >
        {src ? (
          // Signed, short-lived Storage URL of the main photo.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`Foto ${nama}, ${tanggal}`} className="max-h-full max-w-full object-contain" />
        ) : (
          <p className="text-body-s text-white/70">Memuat foto…</p>
        )}
        <button
          type="button"
          aria-label="Foto sebelumnya"
          disabled={index === 0}
          onClick={() => ke(index - 1)}
          className={`absolute left-2 bg-navy/70 ${ICON_BUTTON}`}
        >
          <ChevronLeft aria-hidden className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Foto berikutnya"
          disabled={index === fotos.length - 1}
          onClick={() => ke(index + 1)}
          className={`absolute right-2 bg-navy/70 ${ICON_BUTTON}`}
        >
          <ChevronRight aria-hidden className="size-6" />
        </button>
      </div>

      <div className="flex flex-col items-center gap-2 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        {error && (
          <p role="alert" className="text-body-s text-white">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() => setKonfirmasi(true)}
          className="flex min-h-11 items-center gap-2 rounded-xl px-4 text-body-l text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <Trash2 aria-hidden className="size-5" />
          Hapus
        </button>
      </div>

      {konfirmasi && <HapusKonfirmasi tanggal={tanggal} onHapus={hapus} onBatal={() => setKonfirmasi(false)} />}
    </div>
  );
}

function HapusKonfirmasi({ tanggal, onHapus, onBatal }: { tanggal: string; onHapus: () => void; onBatal: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useDialog(ref, onBatal);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45">
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="flex w-full max-w-[480px] flex-col gap-4 rounded-t-3xl bg-surface px-4 pt-5 pb-[max(16px,env(safe-area-inset-bottom))] text-text"
      >
        <h2 id={titleId} className="text-h2 text-navy">
          Hapus foto ini?
        </h2>
        <p id={descId} className="text-body">
          Foto {tanggal} akan dihapus permanen.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" fullWidth onClick={onBatal}>
            Batal
          </Button>
          <Button variant="danger" fullWidth onClick={onHapus}>
            Hapus
          </Button>
        </div>
      </div>
    </div>
  );
}
