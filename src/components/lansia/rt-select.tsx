"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { chipClasses } from "@/components/ui/chip";
import { lansiaListHref, type ListFilter } from "@/lib/lansia-query";
import { RT } from "@/lib/options";

/** "Semua RT" chip that is really a native select (best on phones). */
export function RtSelect({ filter }: { filter: ListFilter }) {
  const router = useRouter();
  return (
    <span className="relative inline-flex">
      <select
        aria-label="Filter RT"
        value={filter.rt ?? ""}
        onChange={(e) => router.push(lansiaListHref(filter, { rt: e.target.value || undefined }))}
        className={chipClasses(Boolean(filter.rt), "appearance-none pr-10")}
      >
        <option value="">Semua RT</option>
        {RT.map((rt) => (
          <option key={rt.value} value={rt.value}>
            {rt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </span>
  );
}
