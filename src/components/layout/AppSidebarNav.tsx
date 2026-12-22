"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import type { SearchTag } from "@/features/search/schemas";

const TagManagerDialog = dynamic(
  () =>
    import("@/components/tags/TagManagerDialog").then(
      (mod) => mod.TagManagerDialog,
    ),
  { ssr: false },
);

const NAV_ITEMS = [
  { href: "/", label: "Biblioteca" },
  { href: "/favoritos", label: "Favoritos" },
  { href: "/arquivo", label: "Arquivo" },
  { href: "/importar", label: "Importar" },
];

type AppSidebarNavProps = {
  tags: SearchTag[];
  onNavigate?: () => void;
  /** Storybook/demo override */
  activePathname?: string;
};

export function AppSidebarNav({ tags, onNavigate, activePathname }: AppSidebarNavProps) {
  const pathnameFromRouter = usePathname();
  const [clickedPath, setClickedPath] = useState<{
    href: string;
    fromPathname: string;
  } | null>(null);
  const pathname =
    activePathname ??
    (clickedPath?.fromPathname === pathnameFromRouter
      ? clickedPath.href
      : pathnameFromRouter);
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTagId = pathname === "/" ? searchParams.get("tag") : null;
  const [tagManagerOpen, setTagManagerOpen] = useState(false);

  return (
    <nav aria-label="Navegação da biblioteca" className="space-y-6">
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={(e) => {
                  setClickedPath({ href: item.href, fromPathname: pathnameFromRouter });
                  onNavigate?.();
                  // In Storybook mocked navigation, prevent full page jump when possible.
                  if (activePathname !== undefined) e.preventDefault();
                }}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2 text-sm transition-[background-color,color] duration-150 motion-reduce:transition-none ${
                  isActive
                    ? "bg-[var(--surface-muted)] font-semibold text-[var(--foreground)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full bg-[var(--accent)] transition-[opacity,transform] duration-150 motion-reduce:transition-none ${
                    isActive ? "scale-100 opacity-100" : "scale-0 opacity-0"
                  }`}
                />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-3">
          <p className="type-pixel-label text-[var(--muted)]">Tags</p>
          <button
            type="button"
            onClick={() => setTagManagerOpen(true)}
            className="text-xs text-[var(--muted)] underline transition-colors duration-150 motion-reduce:transition-none hover:text-[var(--foreground)]"
          >
            Gerenciar
          </button>
        </div>
        <ul className="max-h-80 space-y-1 overflow-auto pr-1">
          <li>
            <Link
              href="/"
              onClick={onNavigate}
              aria-current={pathname === "/" && !activeTagId ? "page" : undefined}
              className={`flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-[background-color,color] duration-150 motion-reduce:transition-none ${
                pathname === "/" && !activeTagId
                  ? "bg-[var(--surface-muted)] font-medium text-[var(--foreground)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Todas as tags
            </Link>
          </li>
          {tags.map((tag) => {
            const isActive = activeTagId === tag.id;
            const depth = typeof tag.depth === "number" ? Math.min(Math.max(tag.depth, 0), 4) : 0;
            const colorDot: Record<string, string> = {
              slate: "bg-slate-400",
              indigo: "bg-indigo-400",
              teal: "bg-teal-400",
              amber: "bg-amber-400",
              rose: "bg-rose-400",
              violet: "bg-violet-400",
            };
            const dot = colorDot[tag.color ?? "slate"] ?? "bg-[var(--border)]";
            return (
              <li key={tag.id}>
                <Link
                  href={`/?tag=${encodeURIComponent(tag.id)}`}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-[background-color,color] duration-150 motion-reduce:transition-none ${
                    isActive
                      ? "bg-[var(--surface-muted)] font-medium text-[var(--foreground)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  }`}
                  style={{ paddingLeft: `${12 + depth * 12}px` }}
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full transition-[background-color,transform,opacity] duration-150 motion-reduce:transition-none ${isActive ? "bg-[var(--accent)] scale-110" : dot}`}
                  />
                  <span className="truncate">{tag.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {tags.length === 0 ? (
          <p className="px-3 text-xs text-[var(--muted)]">
            Nenhuma tag ainda. Crie uma tag ou importe favoritos.
          </p>
        ) : null}
      </div>

      <TagManagerDialog
        open={tagManagerOpen}
        onClose={() => setTagManagerOpen(false)}
        onChanged={() => router.refresh()}
      />
    </nav>
  );
}
