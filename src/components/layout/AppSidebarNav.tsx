"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { TagTreeNav } from "@/components/tags/TagTreeNav";
import { isValidTagId } from "@/features/search/page-params";
import type { SearchTag } from "@/features/search/schemas";
import { TAG_NAV_BASE_PATHS } from "@/features/tags/tree";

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
  errorMessage?: string | null;
  /** Storybook/demo override */
  activePathname?: string;
};

export function AppSidebarNav({
  tags,
  onNavigate,
  errorMessage,
  activePathname,
}: AppSidebarNavProps) {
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
  const hasTagContext = (TAG_NAV_BASE_PATHS as readonly string[]).includes(pathname);
  const rawTag = hasTagContext ? searchParams.get("tag") : null;
  const activeTagId = isValidTagId(rawTag) ? rawTag : null;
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
        <TagTreeNav
          tags={tags}
          activeTagId={activeTagId}
          query={searchParams.get("q") ?? undefined}
          exact={searchParams.get("exact") === "1"}
          errorMessage={errorMessage}
          onRetry={() => router.refresh()}
          onNavigate={onNavigate}
          activePathname={pathname}
        />
      </div>

      <TagManagerDialog
        open={tagManagerOpen}
        onClose={() => setTagManagerOpen(false)}
        onChanged={() => router.refresh()}
      />
    </nav>
  );
}
