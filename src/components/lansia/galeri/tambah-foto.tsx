"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Camera, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDialog } from "@/components/ui/use-dialog";
import { formatTanggal } from "@/lib/format";
import { olahFoto } from "@/lib/foto-olah";
import { uploadFoto } from "@/lib/foto-upload";
import { GALERI_MAX, useGaleri } from "./galeri-context";

const UPLOAD_FAILED = "Foto gagal diunggah.";

/**
 * Adding a photo from the detail page: a warning first when the gallery is
 * full (Revisi 1 §6.1 no. 4), then a sheet with the camera and the phone's
 * gallery (§6.2). The photo is dated today.
 */
export function TambahFoto({ onDone, onBatal }: { onDone: () => void; onBatal: () => void }) {
  const { fotos } = useGaleri();
  const [lanjut, setLanjut] = useState(fotos.length < GALERI_MAX);
  if (!lanjut) {
    return (
      <PeringatanPenuh
        tanggal={formatTanggal(fotos.at(-1)!.tanggal)}
        onLanjut={() => setLanjut(true)}
        onBatal={onBatal}
      />
    );
  }
  return <PilihSumber onDone={onDone} onBatal={onBatal} />;
}

function Sheet({ label, children, onBatal }: { label: string; children: ReactNode; onBatal: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onBatal);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="flex w-full max-w-[480px] flex-col gap-4 rounded-t-3xl bg-surface px-4 pt-5 pb-[max(16px,env(safe-area-inset-bottom))]"
      >
        {children}
      </div>
    </div>
  );
}

function PeringatanPenuh({
  tanggal,
  onLanjut,
  onBatal,
}: {
  tanggal: string;
  onLanjut: () => void;
  onBatal: () => void;
}) {
  return (
    <Sheet label="Galeri sudah penuh" onBatal={onBatal}>
      <h2 className="text-h2 text-navy">Galeri sudah penuh</h2>
      <p className="text-body text-text">
        Galeri sudah penuh ({GALERI_MAX} foto). Foto tanggal {tanggal} akan dihapus otomatis.
      </p>
      <div className="flex gap-3">
        <Button variant="secondary" fullWidth onClick={onBatal}>
          Batal
        </Button>
        <Button fullWidth onClick={onLanjut}>
          Lanjutkan
        </Button>
      </div>
    </Sheet>
  );
}

function PilihSumber({ onDone, onBatal }: { onDone: () => void; onBatal: () => void }) {
  const { lansiaId, today, actions } = useGaleri();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await olahFoto(file);
    let problem = result.ok ? null : result.error;
    if (result.ok) {
      try {
        problem = await uploadFoto(actions, lansiaId, result.foto, today);
      } catch {
        problem = UPLOAD_FAILED;
      }
    }
    setBusy(false);
    if (problem) setError(problem);
    else onDone();
  };

  return (
    <Sheet label="Tambah foto" onBatal={onBatal}>
      <h2 className="text-h2 text-navy">Tambah foto</h2>
      <p className="text-body-s text-text-2" aria-live="polite">
        {busy ? "Mengunggah foto…" : "Foto dikecilkan otomatis sebelum diunggah"}
      </p>
      <div className="flex flex-col gap-3">
        <Sumber label="Ambil Foto" icon={<Camera aria-hidden className="size-5" />} capture busy={busy} onPick={pick} />
        <Sumber label="Pilih dari Galeri" icon={<Images aria-hidden className="size-5" />} busy={busy} onPick={pick} />
      </div>
      {error && (
        <p role="alert" className="text-body-s text-danger">
          {error}
        </p>
      )}
      <Button variant="secondary" onClick={onBatal}>
        Batal
      </Button>
    </Sheet>
  );
}

type SumberProps = {
  label: string;
  icon: ReactNode;
  capture?: boolean;
  busy: boolean;
  onPick: (file: File | undefined) => void;
};

/** A file input styled as a button; the label opens the camera or the gallery. */
function Sumber({ label, icon, capture, busy, onPick }: SumberProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-primary px-3 text-body-l text-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
    >
      {icon}
      {label}
      <input
        id={id}
        type="file"
        accept="image/*"
        capture={capture ? "environment" : undefined}
        disabled={busy}
        className="sr-only"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}
