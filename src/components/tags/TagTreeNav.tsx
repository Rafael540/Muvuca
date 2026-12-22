"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { SearchTag } from "@/features/search/schemas";
import { tagDotClass } from "@/features/tags/colors";
import {
  buildTagHref,
  buildTagTree,
  formatTagCount,
  getDefaultExpandedIds,
  getTagNavBasePath,
  type TagTreeNode,
} from "@/features/tags/tree";

type TagTreeNavProps = {
  tags: SearchTag[];
  activeTagId?: string | null;
  basePath?: string;
  query?: string;
  exact?: boolean;
  errorMessage?: string | null;
  onNavigate?: () => void;
  onRetry?: () => void;
  /** Storybook/demo override */
  activePathname?: string;
};

export function TagTreeNav({
  tags,
  activeTagId,
  basePath = "/",
  query,
  exact = false,
  errorMessage,
  onNavigate,
  onRetry,
  activePathname,
}: TagTreeNavProps) {
  const path = getTagNavBasePath(activePathname ?? basePath);
  const roots = useMemo(() => buildTagTree(tags), [tags]);
  const defaultExpanded = useMemo(
    () => new Set(getDefaultExpandedIds(roots, activeTagId)),
    [roots, activeTagId],
  );
  const [expandedExtra, setExpandedExtra] = useState<Set<string>>(() => new Set());
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const expandedIds = useMemo(() => {
    const next = new Set(defaultExpanded);
    for (const id of expandedExtra) next.add(id);
    for (const id of collapsed) next.delete(id);
    return next;
  }, [defaultExpanded, expandedExtra, collapsed]);

  function toggle(id: string) {
    const willExpand = !expandedIds.has(id);
    if (willExpand) {
      setCollapsed((current) => {
        if (!current.has(id)) return current;
        const next = new Set(current);
        next.delete(id);
        return next;
      });
      setExpandedExtra((current) => {
        if (defaultExpanded.has(id) || current.has(id)) return current;
        const next = new Set(current);
        next.add(id);
        return next;
      });
    } else {
      setExpandedExtra((current) => {
        if (!current.has(id)) return current;
        const next = new Set(current);
        next.delete(id);
        return next;
      });
      setCollapsed((current) => {
        if (current.has(id)) return current;
        const next = new Set(current);
        next.add(id);
        return next;
      });
    }
  }

  function renderNode(node: TagTreeNode, level: number): React.ReactNode {
    const hasChildren = node.children.length > 0;
    const expanded = expandedIds.has(node.id);
    const isActive = activeTagId === node.id;
    const count = node.rollup_count ?? node.exact_count;
    const groupId = `tag-children-${node.id}`;

    return (
      <li key={node.id}>
        <div
          className="flex items-center gap-0.5"
          style={{ paddingLeft: `${Math.min(level, 5) * 10}px` }}
        >
          {hasChildren ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={groupId}
              aria-label={`${expanded ? "Recolher" : "Expandir"} ${node.name}`}
              onClick={() => toggle(node.id)}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            >
              <ChevronRight
                aria-hidden="true"
                className={`size-3.5 transition-transform duration-150 motion-reduce:transition-none ${
                  expanded ? "rotate-90" : ""
                }`}
                strokeWidth={2}
              />
            </button>
          ) : (
            <span aria-hidden="true" className="size-6 shrink-0" />
          )}
          <Link
            href={buildTagHref(path, node.id, { q: query, exact })}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-w-0 flex-1 items-center gap-2 rounded-[var(--radius-md)] px-2 py-2 text-sm transition-[background-color,color] duration-150 motion-reduce:transition-none ${
              isActive
                ? "bg-[var(--surface-muted)] font-medium text-[var(--foreground)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${isActive ? "bg-[var(--accent)]" : tagDotClass(node.color)}`}
            />
            <span className="truncate">{node.name}</span>
            {typeof count === "number" ? (
              <span className="type-meta ml-auto shrink-0 tabular-nums text-[var(--muted)]">
                <span className="sr-only">
                  {formatTagCount(count)}
                  {node.rollup_count !== undefined && hasChildren
                    ? " incluindo tags filhas"
                    : ""}
                </span>
                <span aria-hidden="true">{count}</span>
              </span>
            ) : null}
          </Link>
        </div>
        {hasChildren && expanded ? (
          <ul id={groupId} role="group" className="mt-0.5 space-y-0.5">
            {node.children.map((child) => renderNode(child, level + 1))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <div className="space-y-2">
      {errorMessage ? (
        <div role="alert" className="space-y-1 px-3 text-xs text-[var(--muted)]">
          <p>{errorMessage}</p>
          {onRetry ? (
            <button type="button" onClick={onRetry} className="underline hover:text-[var(--foreground)]">
              Tentar novamente
            </button>
          ) : null}
        </div>
      ) : null}

      <ul aria-label="Tags da biblioteca" className="max-h-80 space-y-1 overflow-auto pr-1">
        <li>
          <Link
            href={query ? `${path}?q=${encodeURIComponent(query)}` : path}
            onClick={onNavigate}
            aria-current={!activeTagId ? "page" : undefined}
            className={`flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-[background-color,color] duration-150 motion-reduce:transition-none ${
              !activeTagId
                ? "bg-[var(--surface-muted)] font-medium text-[var(--foreground)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            }`}
          >
            Todas as tags
          </Link>
        </li>
        {roots.map((root) => renderNode(root, 0))}
      </ul>

      {tags.length === 0 && !errorMessage ? (
        <p className="px-3 text-xs text-[var(--muted)]">
          Nenhuma tag ainda. Crie uma tag ou importe favoritos.
        </p>
      ) : null}
    </div>
  );
}
