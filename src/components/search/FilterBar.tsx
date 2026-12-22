"use client";

import { SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";

import type { SearchKind, SearchTag } from "@/features/search/schemas";
import { buildTagTree, flattenTagTree } from "@/features/tags/tree";

type FilterBarProps = {
  tags: SearchTag[];
  kind: SearchKind | undefined;
  favorite: boolean;
  archived: boolean;
  tagId: string | undefined;
  tagExact: boolean;
  disabled?: boolean;
  onKindChange: (value: SearchKind | undefined) => void;
  onFavoriteChange: (value: boolean) => void;
  onArchivedChange: (value: boolean) => void;
  onTagIdChange: (value: string | undefined) => void;
  onTagExactChange: (value: boolean) => void;
};

const fieldClass =
  "h-10 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)]";

export function FilterBar({
  tags,
  kind,
  favorite,
  archived,
  tagId,
  tagExact,
  disabled = false,
  onKindChange,
  onFavoriteChange,
  onArchivedChange,
  onTagIdChange,
  onTagExactChange,
}: FilterBarProps) {
  const kindId = useId();
  const tagIdName = useId();
  const exactId = useId();
  const favoriteId = useId();
  const archivedId = useId();
  const controlsId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Ordem hierárquica (pai antes dos filhos) facilita escolher tags em árvores profundas.
  const orderedTags = flattenTagTree(buildTagTree(tags));

  return (
    <div role="group" aria-label="Filtros de busca" className="space-y-3">
      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-controls={controlsId}
        onClick={() => setMobileOpen((open) => !open)}
        className="inline-flex min-h-9 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium md:hidden"
      >
        <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={2} />
        Filtros
      </button>

      <div
        id={controlsId}
        className={`${mobileOpen ? "flex" : "hidden"} flex-wrap items-end gap-3 md:flex`}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor={kindId} className="text-xs font-medium text-[var(--muted)]">
            Tipo
          </label>
          <select
            id={kindId}
            className={fieldClass}
            value={kind ?? ""}
            disabled={disabled}
            onChange={(event) => {
              const value = event.target.value;
              onKindChange(
                value === "link" || value === "prompt" ? value : undefined,
              );
            }}
          >
            <option value="">Todos</option>
            <option value="link">Links</option>
            <option value="prompt">Prompts</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor={tagIdName}
            className="text-xs font-medium text-[var(--muted)]"
          >
            Tag
          </label>
          <select
            id={tagIdName}
            className={`${fieldClass} max-w-56`}
            value={tagId ?? ""}
            disabled={disabled}
            onChange={(event) => {
              const value = event.target.value;
              onTagIdChange(value === "" ? undefined : value);
            }}
          >
            <option value="">Todas as tags</option>
            {orderedTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
        </div>

        <label
          htmlFor={exactId}
          className="flex h-10 items-center gap-2 text-sm text-[var(--foreground)]"
        >
          <input
            id={exactId}
            type="checkbox"
            checked={tagExact}
            disabled={disabled || !tagId}
            onChange={(event) => onTagExactChange(event.target.checked)}
          />
          Somente esta tag
        </label>

        <label
          htmlFor={favoriteId}
          className="flex h-10 items-center gap-2 text-sm text-[var(--foreground)]"
        >
          <input
            id={favoriteId}
            type="checkbox"
            checked={favorite}
            disabled={disabled}
            onChange={(event) => onFavoriteChange(event.target.checked)}
          />
          Favoritos
        </label>

        <label
          htmlFor={archivedId}
          className="flex h-10 items-center gap-2 text-sm text-[var(--foreground)]"
        >
          <input
            id={archivedId}
            type="checkbox"
            checked={archived}
            disabled={disabled}
            onChange={(event) => onArchivedChange(event.target.checked)}
          />
          Arquivados
        </label>
      </div>
    </div>
  );
}
