import Link from "next/link";
import { ChevronRight, CircleAlert } from "lucide-react";
import { BadgePrioritas } from "@/components/ui/badge-prioritas";
import { cn } from "@/components/ui/cn";
import { initials, rtLabel, usiaLabel } from "@/lib/format";
import { isPrioritas, type Prioritas } from "@/lib/options";

export type LansiaCardData = {
  id: string;
  nama_lengkap: string;
  nama_panggilan: string | null;
  usia: number | null;
  rt: string | null;
  prioritas: string | null;
  data_lengkap: boolean | null;
};

// Literal class names so Tailwind keeps them.
const AVATAR_COLOR: Record<Prioritas, string> = {
  P1: "bg-p1-bg text-p1",
  P2: "bg-p2-bg text-p2",
  P3: "bg-p3-bg text-p3",
  P4: "bg-p4-bg text-p4",
};

/** Initials avatar color by priority; grey for "Belum dinilai" (Revisi 1 §5.5). */
export const avatarColor = (prioritas: string | null) =>
  isPrioritas(prioritas) ? AVATAR_COLOR[prioritas] : "bg-input text-text-2";

/** Yellow "Belum lengkap" pill (Revisi 1 §5.5). */
export function PillBelumLengkap() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-p3-bg px-2.5 py-1 text-label whitespace-nowrap text-p3">
      <CircleAlert aria-hidden className="size-3.5" />
      Belum lengkap
    </span>
  );
}

/**
 * One lansia in the list (PRD 5.3): initials avatar in the priority color,
 * name, “nickname” · age · RT, badge. Living situation and visit dates are
 * deliberately not shown on the card.
 */
export function LansiaCard({ lansia }: { lansia: LansiaCardData }) {
  const meta = [
    lansia.nama_panggilan && `“${lansia.nama_panggilan}”`,
    lansia.usia !== null && usiaLabel(lansia.usia),
    rtLabel(lansia.rt),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/database/lansia/${lansia.id}`}
      className="flex items-center gap-4 rounded-2xl bg-surface p-4 shadow-sm focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span
        aria-hidden
        className={cn(
          "flex size-14 shrink-0 items-center justify-center rounded-full text-label",
          avatarColor(lansia.prioritas),
        )}
      >
        {initials(lansia.nama_lengkap)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <h2 className="w-full truncate text-h3 text-navy">{lansia.nama_lengkap}</h2>
        <span className="text-body-s text-text-2">{meta}</span>
        <span className="flex flex-wrap gap-1.5">
          <BadgePrioritas prioritas={lansia.prioritas} />
          {lansia.data_lengkap === false && <PillBelumLengkap />}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 self-start text-text-2" />
    </Link>
  );
}
