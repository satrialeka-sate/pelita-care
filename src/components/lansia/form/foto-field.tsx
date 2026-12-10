"use client";

import type { ReactNode } from "react";
import { Camera, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FotoBaru } from "@/lib/foto-olah";
import { FotoSumber, useOlahFoto, usePreview } from "../foto-sumber";
import { FormCard } from "./form-card";

type FotoFieldProps = {
  file: FotoBaru | null;
  onChange: (file: FotoBaru | null) => void;
  /** PRD 8.10: no consent to be photographed -> no photo. */
  disabled: boolean;
  /** A photo is already stored. */
  adaFoto: boolean;
  error?: string;
  title: string;
  subtitle: string;
  /** Shown while disabled (no consent). */
  disabledNote: string;
  /** Extra fields below the photo, e.g. a note (visit report). */
  children?: ReactNode;
};

/** Photo of the visit report: optional, never a condition for help. */
export function FotoField({ file, onChange, disabled, adaFoto, error, title, subtitle, disabledNote, children }: FotoFieldProps) {
  const preview = usePreview(file);
  const { busy, error: invalid, pick } = useOlahFoto(onChange);
  const message = invalid ?? error;

  return (
    <FormCard icon={Camera} title={title} subtitle={subtitle}>
      {disabled && <p className="text-body-s text-text-2">{disabledNote}</p>}
      {!disabled && adaFoto && !file && (
        <p className="text-body-s text-text-2">Sudah ada foto. Pilih foto baru untuk menggantinya.</p>
      )}

      {file && preview ? (
        <div className="flex items-center gap-4">
          {/* Local blob preview: nothing for the image optimizer to do. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Pratinjau foto" className="size-24 rounded-xl object-cover" />
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-body-s text-text">Foto siap disimpan</p>
            <Button variant="ghost" className="min-h-12 justify-start px-0" onClick={() => onChange(null)}>
              Hapus foto
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-primary p-4">
          <p className="text-center text-caption text-text-2" aria-live="polite">
            {busy ? "Mengolah foto…" : "Foto dikecilkan otomatis sebelum diunggah"}
          </p>
          <div className="flex gap-3">
            <FotoSumber
              label="Ambil Foto"
              icon={<Camera aria-hidden className="size-5" />}
              capture
              disabled={disabled || busy}
              onPick={pick}
              className="flex-1"
            />
            <FotoSumber
              label="Galeri"
              icon={<Images aria-hidden className="size-5" />}
              disabled={disabled || busy}
              onPick={pick}
              className="flex-1"
            />
          </div>
        </div>
      )}

      {message && (
        <p role="alert" className="text-body-s text-danger">
          {message}
        </p>
      )}
      {children}
    </FormCard>
  );
}
