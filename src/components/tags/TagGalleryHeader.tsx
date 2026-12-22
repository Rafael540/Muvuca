import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import type { SearchTag } from "@/features/search/schemas";
import { tagDotClass } from "@/features/tags/colors";
import {
  buildTagHref,
  countTagDescendants,
  formatTagCount,
  getTagAncestors,
  getTagChildren,
  getTagNavBasePath,
} from "@/features/tags/tree";

import { TagBreadcrumbs } from "./TagBreadcrumbs";

type TagGalleryHeaderProps = {
  tags: SearchTag[];
  activeTagId?: string | null;
  basePath?: string;
  query?: string;
  exact?: boolean;
  onExactChange?: (exact: boolean) => void;
};

const SECTION_COPY: Record<string, { eyebrow: string; title: string }> = {
  "/": { eyebrow: "Sua estante", title: "Biblioteca" },
  "/favoritos": { eyebrow: "Sua seleção", title: "Favoritos" },
  "/arquivo": { eyebrow: "Fora da estante", title: "Arquivo" },
};

export function TagGalleryHeader({
  tags,
  activeTagId,
  basePath = "/",
  query,
  exact = false,
  onExactChange,
}: TagGalleryHeaderProps) {
  const path = getTagNavBasePath(basePath);
  const section = SECTION_COPY[path] ?? SECTION_COPY["/"]!;
  const activeTag = activeTagId ? tags.find((tag) => tag.id === activeTagId) : undefined;
  const ancestors = activeTagId ? getTagAncestors(tags, activeTagId) : [];
  const parent = ancestors.length >= 2 ? ancestors[ancestors.length - 2] : undefined;
  const children = activeTagId ? getTagChildren(tags, activeTagId) : [];
  const descendantCount = activeTagId ? countTagDescendants(tags, activeTagId) : 0;
  const hasRollupCounts =
    typeof activeTag?.rollup_count === "number" &&
    typeof activeTag?.exact_count === "number";

  return (
    <header className="space-y-4">
      {activeTagId ? (
        <TagBreadcrumbs
          tags={tags}
          activeTagId={activeTagId}
          basePath={path}
          query={query}
          exact={exact}
        />
      ) : (
        <p className="type-pixel-label text-[var(--muted)]">{section.eyebrow}</p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="type-display break-words">
            {activeTag ? activeTag.name : section.title}
          </h1>
          {activeTag?.description ? (
            <p className="text-sm text-[var(--muted)]">{activeTag.description}</p>
          ) : null}
        </div>

        {activeTag && parent ? (
          <Link
            href={buildTagHref(path, parent.id, { q: query })}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--muted)] transition-colors duration-150 motion-reduce:transition-none hover:text-[var(--foreground)]"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" strokeWidth={2} />
            {parent.name}
          </Link>
        ) : null}
      </div>

      {activeTagId && !activeTag ? (
        <Alert variant="error" title="Tag não encontrada">
          Esta tag não existe ou foi removida.{" "}
          <Link href={query ? `${path}?q=${encodeURIComponent(query)}` : path}>
            Ver toda a biblioteca
          </Link>
          .
        </Alert>
      ) : null}

      {activeTag && descendantCount > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={!exact}
              disabled={!onExactChange}
              onChange={(event) => onExactChange?.(!event.target.checked)}
            />
            Incluir tags filhas
          </label>
          {hasRollupCounts ? (
            <p className="type-meta text-[var(--muted)]">
              {formatTagCount(exact ? activeTag.exact_count! : activeTag.rollup_count!)}
              {" · "}
              {exact
                ? `de ${formatTagCount(activeTag.rollup_count!)} na subárvore`
                : `${formatTagCount(activeTag.exact_count!)} diretamente nesta tag`}
            </p>
          ) : null}
        </div>
      ) : null}

      {activeTag && children.length > 0 ? (
        <section aria-label={`Tags filhas de ${activeTag.name}`} className="space-y-2">
          <p className="type-pixel-label text-[var(--muted)]">
            Tags filhas ({children.length})
          </p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {children.map((child) => {
              const count = child.rollup_count ?? child.exact_count;
              return (
                <li key={child.id}>
                  <Link
                    href={buildTagHref(path, child.id, { q: query })}
                    className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-[var(--shadow-soft)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 rounded-full ${tagDotClass(child.color)}`}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">{child.name}</span>
                    {typeof count === "number" ? (
                      <span className="type-meta shrink-0 tabular-nums text-[var(--muted)]">
                        <span className="sr-only">{formatTagCount(count)}</span>
                        <span aria-hidden="true">{count}</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </header>
  );
}
