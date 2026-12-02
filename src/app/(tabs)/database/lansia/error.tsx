"use client";

import { Button } from "@/components/ui/button";

// Data errors show one short, non-technical message (PRD 3: no "error").
// The thrown DataError carries no personal data, but its text is not shown.
export default function LansiaError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-h3 text-navy">Data belum bisa ditampilkan.</p>
      <p className="text-body text-text-2">Periksa koneksi internet, lalu coba lagi.</p>
      <Button onClick={reset}>Coba lagi</Button>
    </main>
  );
}
