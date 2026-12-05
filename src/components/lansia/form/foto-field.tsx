import { useEffect, useState, type ReactNode } from "react";
import { Camera, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { olahFoto, type FotoBaru } from "@/lib/foto-olah";
import { FormCard } from "./form-card";

type FotoFieldProps = {
  file: FotoBaru | null;
  onChange: (file: FotoBaru | null) => void;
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

/** Object URL for a local preview of the thumbnail, released when it changes. */
function usePreview(file: FotoBaru | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file.thumb);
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
  const [invalid, setInvalid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const preview = usePreview(file);
  const message = invalid ?? error;

  // Revisi 1 §6.2: resized and stripped of EXIF as soon as it is picked.
  const pick = async (picked: File | undefined) => {
    if (!picked) return;
    setBusy(true);
    const result = await olahFoto(picked);
    setBusy(false);
    setInvalid(result.ok ? null : result.error);
    if (result.ok) onChange(result.foto);
  };

  const source = (label: string, icon: ReactNode, capture?: "environment") => (
    <label className="flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-primary px-3 text-body-l text-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary">
      {icon}
      {label}
      <input
        type="file"
        accept="image/*"
        capture={capture}
        disabled={disabled || busy}
        className="sr-only"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );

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
            {source("Ambil Foto", <Camera aria-hidden className="size-5" />, "environment")}
            {source("Galeri", <Images aria-hidden className="size-5" />)}
          </div>
        </div>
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
