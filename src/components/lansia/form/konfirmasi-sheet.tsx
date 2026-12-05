"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { CheckboxCard } from "@/components/ui/checkbox-card";
import type { IsianKurang } from "@/lib/kelengkapan";

type KonfirmasiSheetProps = {
  kurang: IsianKurang[];
  /** null hides the consent box (already ticked in step 8). */
  setujuDidata: boolean | null;
  onSetujuDidata: (value: boolean) => void;
  onSimpan: () => void;
  onBatal: () => void;
};

/**
 * "Data belum lengkap" bottom sheet before saving incomplete data
 * (Revisi 1 §5.4). Consent to be recorded may be ticked here but can be
 * skipped (§5.7). Focus stays inside; Escape closes it.
 */
export function KonfirmasiSheet({ kurang, setujuDidata, onSetujuDidata, onSimpan, onBatal }: KonfirmasiSheetProps) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current!;
    sheet.querySelector<HTMLElement>("button")!.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onBatal();
      if (event.key !== "Tab") return;
      const items = [...sheet.querySelectorAll<HTMLElement>("input, button")];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onBatal]);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/45">
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[85dvh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-t-3xl bg-surface px-4 pt-5 pb-[max(16px,env(safe-area-inset-bottom))]"
      >
        <h2 id={titleId} className="text-h2 text-navy">
          Data belum lengkap
        </h2>
        <p className="text-body text-text">
          Masih ada {kurang.length} isian kosong. Data tetap bisa disimpan dan dilengkapi nanti.
        </p>
        <ul className="list-disc pl-5 text-body-s text-text-2">
          {kurang.map(({ label }) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
        {setujuDidata !== null && (
          <CheckboxCard
            label="Lansia atau wali sudah setuju didata"
            checked={setujuDidata}
            onChange={onSetujuDidata}
          />
        )}
        <div className="flex flex-col gap-3">
          <Button onClick={onSimpan}>Simpan</Button>
          <Button variant="secondary" onClick={onBatal}>
            Lanjut Mengisi
          </Button>
        </div>
      </div>
    </div>
  );
}
