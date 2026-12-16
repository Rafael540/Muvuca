export function LibraryCardSkeletons() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="space-y-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <div className="flex gap-3">
            <div className="aspect-[16/10] w-24 shrink-0 animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-muted)]" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-3 w-14 animate-pulse rounded-full bg-[var(--surface-muted)]" />
              <div className="h-4 w-full animate-pulse rounded-[var(--radius-sm)] bg-[var(--surface-muted)]" />
              <div className="h-3 w-2/3 animate-pulse rounded-full bg-[var(--surface-muted)]" />
            </div>
          </div>
          <div className="h-3 w-full animate-pulse rounded-full bg-[var(--surface-muted)]" />
          <div className="h-3 w-4/5 animate-pulse rounded-full bg-[var(--surface-muted)]" />
        </div>
      ))}
    </div>
  );
}
