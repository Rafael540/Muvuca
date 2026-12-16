"use client";

import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

type DropdownMenuContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentId: string;
};

const Ctx = React.createContext<DropdownMenuContextValue | null>(null);
function useCtx() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error("DropdownMenu components must be used inside <DropdownMenu>.");
  return ctx;
}

export function DropdownMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const contentId = React.useId();
  return <Ctx.Provider value={{ open, setOpen, triggerRef, contentId }}>{children}</Ctx.Provider>;
}

export function DropdownMenuTrigger({
  children,
  className,
  "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  const { open, setOpen, triggerRef, contentId } = useCtx();
  return (
    <button
      ref={triggerRef}
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={contentId}
      aria-label={ariaLabel}
      className={className}
      onClick={() => setOpen(!open)}
    >
      {children}
    </button>
  );
}

export function DropdownMenuContent({
  children,
  className,
  align = "end",
}: {
  children: React.ReactNode;
  className?: string;
  align?: "start" | "end";
}) {
  const { open, setOpen, triggerRef, contentId } = useCtx();
  const ref = React.useRef<HTMLDivElement>(null);
  const [style, setStyle] = React.useState<React.CSSProperties>({});

  React.useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setStyle({
      position: "fixed",
      top: r.bottom + 6,
      left: align === "end" ? undefined : r.left,
      right: align === "end" ? window.innerWidth - r.right : undefined,
      zIndex: 50,
    });
  }, [open, align, triggerRef]);

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const items = ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])');
        if (!items?.length) return;
        e.preventDefault();
        const list = Array.from(items);
        const idx = list.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "ArrowDown" ? (idx + 1) % list.length : (idx - 1 + list.length) % list.length;
        list[next]?.focus();
      }
    }
    function onPointerDown(e: MouseEvent) {
      const t = e.target as Node;
      if (ref.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open, setOpen, triggerRef]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={ref}
      id={contentId}
      role="menu"
      aria-orientation="vertical"
      style={style}
      className={cn(
        "min-w-40 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
}

export function DropdownMenuItem({
  children,
  className,
  onSelect,
  disabled,
}: {
  children: React.ReactNode;
  className?: string;
  onSelect?: () => void;
  disabled?: boolean;
}) {
  const { setOpen, triggerRef } = useCtx();
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2 rounded-[calc(var(--radius-sm)-2px)] px-3 py-2 text-left text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)] disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      onClick={() => {
        onSelect?.();
        setOpen(false);
        triggerRef.current?.focus();
      }}
    >
      {children}
    </button>
  );
}
