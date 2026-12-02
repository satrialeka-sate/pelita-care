"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Calendar, House, Users, type LucideIcon } from "lucide-react";
import { cn } from "./cn";

type TabId = "beranda" | "lansia" | "kunjungan" | "panduan";

const TABS: ReadonlyArray<{ id: TabId; label: string; href: string; icon: LucideIcon }> = [
  { id: "beranda", label: "Beranda", href: "/", icon: House },
  { id: "lansia", label: "Lansia", href: "/database/lansia", icon: Users },
  { id: "kunjungan", label: "Kunjungan", href: "/kunjungan", icon: Calendar },
  { id: "panduan", label: "Panduan", href: "/database/panduan", icon: BookOpen },
];

const isWithin = (path: string, base: string) =>
  path === base || path.startsWith(`${base}/`);

/**
 * Which tab is active for a route. Every Module 1 screen except Panduan
 * lights the Lansia tab, as in Figma 1.2 (Database & Mapping).
 */
export function activeTab(pathname: string): TabId {
  if (isWithin(pathname, "/database/panduan")) return "panduan";
  if (isWithin(pathname, "/database")) return "lansia";
  if (isWithin(pathname, "/kunjungan")) return "kunjungan";
  return "beranda";
}

/** Reads the current route. Wrap in <Suspense> on dynamic routes. */
export function BottomNav() {
  return <BottomNavView current={activeTab(usePathname())} />;
}

/** The nav itself; `current: null` marks no tab (Suspense fallback). */
export function BottomNavView({ current }: { current: TabId | null }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="sticky bottom-0 mt-auto grid grid-cols-4 gap-1 rounded-t-3xl bg-surface px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] shadow-nav"
    >
      {TABS.map(({ id, label, href, icon: Icon }) => {
        const active = id === current;
        return (
          <Link
            key={id}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-body-s",
              active ? "bg-primary-soft text-primary" : "text-text-2",
            )}
          >
            <Icon aria-hidden className="size-6" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
