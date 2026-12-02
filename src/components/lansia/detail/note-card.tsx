import { useId } from "react";
import { Lock } from "lucide-react";
import { SectionHeader } from "./detail-section-card";

/** Catatan Terbatas (PRD 7 no. 45): restricted free-text note. */
export function NoteCard({ note }: { note: string | null }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-3xl bg-surface p-4 shadow-sm">
      <SectionHeader id={headingId} icon={Lock} title="Catatan Terbatas" subtitle="Jangan disebarkan" locked />
      <p className="mt-3 text-body text-text">{note || "Tidak ada catatan"}</p>
    </section>
  );
}
