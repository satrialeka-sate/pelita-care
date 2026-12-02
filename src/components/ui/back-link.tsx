import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Kembali"
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-navy shadow-sm focus-visible:outline-2 focus-visible:outline-primary"
    >
      <ChevronLeft aria-hidden className="size-6" />
    </Link>
  );
}
