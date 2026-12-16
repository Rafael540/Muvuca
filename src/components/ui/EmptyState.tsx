type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 96 60"
        className="h-14 w-auto"
        fill="none"
      >
        <rect
          x="8"
          y="14"
          width="34"
          height="34"
          rx="6"
          stroke="var(--border)"
          strokeWidth="2"
        />
        <rect
          x="54"
          y="14"
          width="34"
          height="34"
          rx="6"
          stroke="var(--border)"
          strokeWidth="2"
        />
        <circle cx="48" cy="31" r="6" fill="var(--accent)" />
        <path
          d="M20 34h10M62 34h12M27 26h-3M66 26h5"
          stroke="var(--muted)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <p className="type-heading text-base">{title}</p>
      <p className="max-w-md text-sm text-[var(--muted)]">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-sm font-medium text-[var(--foreground)]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
