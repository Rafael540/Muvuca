"use client";

import type { SearchItem } from "@/features/search/schemas";

type LibraryCardProps = {
  item: SearchItem;
  active: boolean;
  selected: boolean;
  onSelect: () => void;
  onHover: () => void;
  ref?: React.Ref<HTMLButtonElement>;
};

function fallbackLabel(item: SearchItem): string {
  if (item.kind === "prompt") return "PROMPT";
  const source = item.title.trim() || item.domain || "?";
  return source.slice(0, 1).toUpperCase();
}

export function LibraryCard({
  item,
  active,
  selected,
  onSelect,
  onHover,
  ref,
}: LibraryCardProps) {
  const isPrompt = item.kind === "prompt";

  return (
    <button
      ref={ref}
      id={`search-option-${item.id}`}
      type="button"
      role="option"
      aria-selected={active || selected}
      data-testid="search-result"
      data-selected={selected ? "true" : undefined}
      onClick={onSelect}
      onMouseEnter={onHover}
      className={`flex h-full w-full flex-col gap-3 rounded-[var(--radius-lg)] border bg-[var(--surface)] p-4 text-left transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        active || selected
          ? "border-[var(--accent)]"
          : "border-[var(--border)]"
      }`}
    >
      <span className="flex gap-3">
        <span
          aria-hidden="true"
          className={`flex aspect-[16/10] w-24 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] ${
            isPrompt
              ? "type-pixel-label text-[var(--muted)]"
              : "text-xl font-semibold text-[var(--foreground)]"
          }`}
        >
          {fallbackLabel(item)}
        </span>
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-[var(--radius-full)] border border-[var(--border)] px-2 py-0.5 type-meta text-[var(--muted)]">
              {isPrompt ? "Prompt" : "Link"}
            </span>
            {item.favorite ? (
              <span className="type-meta text-[var(--link)]">
                Favorito
              </span>
            ) : null}
            {item.archived_at ? (
              <span className="type-meta text-[var(--muted)]">Arquivado</span>
            ) : null}
          </span>
          <span className="block line-clamp-2 font-medium text-[var(--foreground)]">
            {item.title}
          </span>
          {item.domain ? (
            <span className="type-meta block truncate text-[var(--muted)]">
              {item.domain}
            </span>
          ) : null}
        </span>
      </span>

      {item.description ? (
        <span className="block line-clamp-3 text-sm text-[var(--muted)]">
          {item.description}
        </span>
      ) : null}

      {isPrompt && item.prompt_preview ? (
        <span className="block line-clamp-2 rounded-[var(--radius-sm)] bg-[var(--background)] px-2 py-1.5 font-mono text-xs text-[var(--foreground)]">
          {item.prompt_preview}
        </span>
      ) : null}

      {item.tags.length > 0 ? (
        <span className="mt-auto flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-[var(--radius-full)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--foreground)]"
            >
              #{tag.name}
            </span>
          ))}
        </span>
      ) : null}
    </button>
  );
}
