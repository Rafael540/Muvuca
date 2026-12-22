"use client";

import { Menu, X } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";

import type { SearchTag } from "@/features/search/schemas";

import { AppSidebarNav } from "./AppSidebarNav";
import { ShellSearch } from "./ShellSearch";

type MobileMenuProps = {
  tags: SearchTag[];
  errorMessage?: string | null;
};

export function MobileMenu({ tags, errorMessage }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <div className="relative lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-navigation"
        onClick={() => setOpen((value) => !value)}
        aria-label="Menu"
        className="inline-flex h-10 w-10 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-0 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] active:bg-[var(--surface-muted)] sm:w-auto sm:px-3"
      >
        {open ? (
          <X aria-hidden="true" className="size-4" strokeWidth={2} />
        ) : (
          <Menu aria-hidden="true" className="size-4" strokeWidth={2} />
        )}
        <span className="hidden sm:inline">Menu</span>
      </button>

      {open ? (
        <div
          id="mobile-navigation"
          className="absolute left-0 top-12 z-40 w-[min(20rem,calc(100vw-2rem))] space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-lg"
          style={{ animation: "menu-pop 150ms cubic-bezier(0.2, 0, 0, 1)" }}
        >
          <div className="flex items-center justify-between">
            <p className="type-heading text-base">Navegação</p>
            <button
              type="button"
              onClick={close}
              className="rounded-[var(--radius-md)] px-2 py-1 text-xs underline"
            >
              Fechar
            </button>
          </div>
          <Suspense fallback={null}>
            <ShellSearch ariaLabel="Buscar no Muvuca pelo menu" />
          </Suspense>
          <Suspense fallback={null}>
            <AppSidebarNav
              tags={tags}
              errorMessage={errorMessage}
              onNavigate={() => setOpen(false)}
            />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}
