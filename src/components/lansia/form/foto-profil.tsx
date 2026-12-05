"use client";

import type { ReactNode } from "react";
import { Camera, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckboxCard } from "@/components/ui/checkbox-card";
import type { FotoBaru } from "@/lib/foto-olah";
import { FotoSumber, useOlahFoto, usePreview } from "../foto-sumber";
import { FormCard } from "./form-card";

type FotoProfilProps = {
  foto: FotoBaru | null;
  onFoto: (foto: FotoBaru | null) => void;
  /** setuju_difoto, the same field as the box on step 8. */
  setuju: boolean;
  onSetuju: (value: boolean) => void;
  /** Editing a lansia who already has photos. */
  adaFoto: boolean;
  error?: string;
  /** The Tanggal Foto input, shown once a photo is chosen. */
  dateField: ReactNode;
};

const ICON = "size-5";

/**
 * Profile photo at the top of step 1 (Revisi 1 §6.5). The photo is only
 * uploaded after the data is saved, and becomes the newest gallery photo.
 */
export function FotoProfil({ foto, onFoto, setuju, onSetuju, adaFoto, error, dateField }: FotoProfilProps) {
  const preview = usePreview(foto);
  const { busy, error: invalid, pick } = useOlahFoto(onFoto);
  const message = invalid ?? error;
  const off = !setuju || busy;

  return (
    <FormCard icon={Camera} title="Foto Profil" subtitle="Opsional · foto bukan syarat menerima bantuan">
      <div className="flex items-center gap-4">
        {foto && preview ? (
          // Local blob preview: nothing for the image optimizer to do.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Pratinjau foto" className="size-30 shrink-0 rounded-2xl object-cover" />
        ) : (
          <div
            data-testid="foto-kotak"
            className="flex size-30 shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-primary bg-primary-soft text-primary"
          >
            <Camera aria-hidden className="size-10" />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {foto ? (
            <>
              <FotoSumber label="Ganti" icon={<Images aria-hidden className={ICON} />} disabled={off} onPick={pick} />
              <Button variant="ghost" className="min-h-12" onClick={() => onFoto(null)}>
                Hapus
              </Button>
            </>
          ) : (
            <>
              <FotoSumber
                label="Ambil Foto"
                icon={<Camera aria-hidden className={ICON} />}
                capture
                disabled={off}
                onPick={pick}
              />
              <FotoSumber label="Galeri" icon={<Images aria-hidden className={ICON} />} disabled={off} onPick={pick} />
            </>
          )}
        </div>
      </div>

      <CheckboxCard label="Lansia atau wali setuju difoto" checked={setuju} onChange={onSetuju} />
      <p className="text-body-s text-text-2" aria-live="polite">
        {busy && "Mengolah foto…"}
        {!busy && adaFoto && !foto && "Foto baru akan ditambahkan ke galeri; foto lama tetap tersimpan."}
      </p>
      {message && (
        <p role="alert" className="text-body-s text-danger">
          {message}
        </p>
      )}
      {foto && dateField}
    </FormCard>
  );
}
