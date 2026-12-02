import { BackLink } from "./back-link";

export function AppBar({ title, backHref }: { title: string; backHref?: string }) {
  return (
    <header className="flex min-h-16 items-center gap-3 px-4 pt-3 pb-2">
      {backHref && <BackLink href={backHref} />}
      <h1 className="truncate text-h2 text-navy">{title}</h1>
    </header>
  );
}
