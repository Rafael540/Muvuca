import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { SearchTag } from "@/features/search/schemas";
import { buildTagHref, getTagAncestors, getTagNavBasePath } from "@/features/tags/tree";

type TagBreadcrumbsProps = {
  tags: SearchTag[];
  activeTagId: string;
  basePath?: string;
  query?: string;
  exact?: boolean;
};

const BASE_LABELS: Record<string, string> = {
  "/": "Biblioteca",
  "/favoritos": "Favoritos",
  "/arquivo": "Arquivo",
};

export function TagBreadcrumbs({
  tags,
  activeTagId,
  basePath = "/",
  query,
  exact = false,
}: TagBreadcrumbsProps) {
  const path = getTagNavBasePath(basePath);
  const ancestors = getTagAncestors(tags, activeTagId);

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]">
        <li className="flex items-center gap-1.5">
          <Link
            href={query ? `${path}?q=${encodeURIComponent(query)}` : path}
            className="rounded-[var(--radius-sm)] underline-offset-4 hover:text-[var(--foreground)] hover:underline"
          >
            {BASE_LABELS[path] ?? "Biblioteca"}
          </Link>
        </li>
        {ancestors.map((tag, index) => {
          const isLast = index === ancestors.length - 1;
          return (
            <li key={tag.id} className="flex items-center gap-1.5">
              <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" strokeWidth={2} />
              {isLast ? (
                <span aria-current="page" className="font-medium text-[var(--foreground)]">
                  {tag.name}
                </span>
              ) : (
                <Link
                  href={buildTagHref(path, tag.id, { q: query })}
                  className="rounded-[var(--radius-sm)] underline-offset-4 hover:text-[var(--foreground)] hover:underline"
                >
                  {tag.name}
                </Link>
              )}
            </li>
          );
        })}
        {ancestors.length === 0 ? (
          <li className="flex items-center gap-1.5">
            <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" strokeWidth={2} />
            <span aria-current="page" className="font-medium text-[var(--foreground)]">
              Tag não encontrada
            </span>
          </li>
        ) : null}
        {ancestors.length > 0 && exact ? (
          <li className="flex items-center gap-1.5">
            <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" strokeWidth={2} />
            <span className="type-meta text-[var(--muted)]">somente esta tag</span>
          </li>
        ) : null}
      </ol>
    </nav>
  );
}
