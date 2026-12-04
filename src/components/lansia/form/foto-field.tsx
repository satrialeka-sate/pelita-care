import { useEffect, useId, useState, type ReactNode } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkFoto, FOTO_ACCEPT } from "@/lib/foto-rules";
import { FormCard } from "./form-card";

type FotoFieldProps = {
  file: File | null;
  onChange: (file: File | null) => void;
  /** PRD 8.10: no consent to be photographed -> no photo. */
  disabled: boolean;
  /** A photo is already stored (edit form). */
  adaFoto: boolean;
  error?: string;
  /** The Tanggal Foto input, shown once there is a photo. */
  dateField?: ReactNode;
  title?: string;
  subtitle?: string;
  /** Shown while disabled (no consent). */
  disabledNote?: string;
  /** Extra fields below the photo, e.g. a note (visit report). */
  children?: ReactNode;
};

/** Object URL for a local preview, released when the file changes. */
function usePreview(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL only exists in the browser
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [file]);
  return url;
}

/** Foto Terakhir (Figma 1.6 step 8): optional, never a condition for help. */
export function FotoField({
  file,
  onChange,
  disabled,
  adaFoto,
  error,
  dateField,
  title = "Foto Terakhir",
  subtitle = "Opsional · foto bukan syarat menerima bantuan",
  disabledNote = "Centang “Setuju difoto” untuk menambahkan foto.",
  children,
}: FotoFieldProps) {
  const inputId = useId();
  const [invalid, setInvalid] = useState<string | null>(null);
  const preview = usePreview(file);
  const message = invalid ?? error;

  const pick = (picked: File | undefined) => {
    if (!picked) return;
    const problem = checkFoto(picked);
    setInvalid(problem);
    if (!problem) onChange(picked);
  };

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
            <p className="truncate text-body-s text-text">{file.name}</p>
            <Button variant="ghost" className="min-h-12 justify-start px-0" onClick={() => onChange(null)}>
              Hapus foto
            </Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary px-4 text-center has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
        >
          <Camera aria-hidden className="size-7 text-primary" />
          <span className="text-body-l text-primary">Ambil atau unggah foto</span>
          <span className="text-caption text-text-2">JPG, PNG, atau WebP, maks. 5 MB</span>
          <input
            id={inputId}
            type="file"
            accept={FOTO_ACCEPT}
            disabled={disabled}
            className="sr-only"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}

      {message && (
        <p role="alert" className="text-body-s text-danger">
          {message}
        </p>
      )}
      {!disabled && (file || adaFoto) && dateField}
      {children}
    </FormCard>
  );
}
