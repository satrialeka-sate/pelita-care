/** Placeholder while the form's data (volunteers, stored profile) loads. */
export function FormSkeleton() {
  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pt-20" aria-busy="true" aria-label="Memuat form">
      <div className="h-8 w-2/3 animate-pulse rounded-xl bg-surface" />
      <div className="h-64 animate-pulse rounded-3xl bg-surface" />
      <div className="h-80 animate-pulse rounded-3xl bg-surface" />
    </main>
  );
}
