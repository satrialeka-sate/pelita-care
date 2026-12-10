"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { olahFoto, type FotoBaru } from "@/lib/foto-olah";

type FotoSumberProps = {
  label: string;
  icon?: ReactNode;
  /** Opens the camera straight away (Revisi 1 §6.2); without it, the phone's gallery. */
  capture?: boolean;
  disabled: boolean;
  onPick: (file: File | undefined) => void;
  className?: string;
};

/** A file input styled as a button: "Ambil Foto" or "Galeri". */
export function FotoSumber({ label, icon, capture, disabled, onPick, className }: FotoSumberProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-primary px-3 text-body-l text-primary",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
        className,
      )}
    >
      {icon}
      {label}
      <input
        id={id}
        type="file"
        accept="image/*"
        capture={capture ? "environment" : undefined}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}

/**
 * Processes a picked photo (resize, no EXIF) and hands the result on;
 * busy while working, with the user-facing message when it fails.
 */
export function useOlahFoto(onFoto: (foto: FotoBaru) => void | Promise<string | null>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await olahFoto(file);
    const problem = result.ok ? ((await onFoto(result.foto)) ?? null) : result.error;
    setBusy(false);
    setError(problem);
  };

  return { busy, error, pick };
}

/** Object URL for a local preview of the thumbnail, released when it changes. */
export function usePreview(file: FotoBaru | null) {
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

