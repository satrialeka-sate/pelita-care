import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "./cn";
import { UnderConstructionTrigger } from "./under-construction";

/** A menu row either navigates (href) or is not built yet (modal). */
export type MenuItem = { title: string; icon: ReactNode } & (
  | { href: string; underConstruction?: never }
  | { underConstruction: true; href?: never }
);

type MenuListProps = {
  items: readonly MenuItem[];
  /** lg = Menu Utama on Beranda; md = module menus. */
  size?: "lg" | "md";
};

const ROW =
  "flex min-h-12 w-full items-center gap-3 rounded-xl py-2 text-left text-brand-blue " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * Numbered one-column menu (PRD 3): small icon, one-line title, chevron,
 * no card background. Stays a Server Component; only unfinished rows
 * hydrate (UnderConstructionTrigger).
 */
export function MenuList({ items, size = "md" }: MenuListProps) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item, index) => {
        const content = (
          <MenuRowContent number={index + 1} item={item} size={size} />
        );
        return (
          <li key={item.title}>
            {item.underConstruction ? (
              <UnderConstructionTrigger className={ROW}>{content}</UnderConstructionTrigger>
            ) : (
              <Link href={item.href} className={ROW}>
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function MenuRowContent({
  number,
  item,
  size,
}: {
  number: number;
  item: MenuItem;
  size: "lg" | "md";
}) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "flex shrink-0 items-center justify-center",
          size === "lg" ? "size-10" : "size-7",
        )}
      >
        {item.icon}
      </span>
      <span
        data-testid="menu-title"
        className={cn(
          "min-w-0 flex-1 truncate",
          size === "lg" ? "text-h3" : "text-body-l font-bold",
        )}
      >
        {number}. {item.title}
      </span>
      <ChevronRight
        aria-hidden
        data-testid="menu-chevron"
        className="size-5 shrink-0 text-muted"
      />
    </>
  );
}
