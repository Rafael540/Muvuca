import { LibraryCardSkeletons } from "@/components/library/LibraryCardSkeletons";

export default function PrivateAppLoading() {
  return (
    <div role="status" aria-live="polite" aria-label="Carregando biblioteca" className="space-y-5">
      <div className="space-y-2" aria-hidden="true">
        <div className="h-3 w-24 animate-pulse rounded-full bg-[var(--surface-muted)]" />
        <div className="h-9 w-48 animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-muted)]" />
      </div>
      <div aria-hidden="true" className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-muted)]" />
      <LibraryCardSkeletons />
    </div>
  );
}
