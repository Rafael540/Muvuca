"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type TooltipProps = {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom";
};

export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);

  const trigger = React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
    "aria-describedby": open ? id : undefined,
    onFocus: (e: React.FocusEvent) => {
      (children.props as { onFocus?: (e: React.FocusEvent) => void }).onFocus?.(e);
      setOpen(true);
    },
    onBlur: (e: React.FocusEvent) => {
      (children.props as { onBlur?: (e: React.FocusEvent) => void }).onBlur?.(e);
      setOpen(false);
    },
    onMouseEnter: (e: React.MouseEvent) => {
      (children.props as { onMouseEnter?: (e: React.MouseEvent) => void }).onMouseEnter?.(e);
      setOpen(true);
    },
    onMouseLeave: (e: React.MouseEvent) => {
      (children.props as { onMouseLeave?: (e: React.MouseEvent) => void }).onMouseLeave?.(e);
      setOpen(false);
    },
  });

  return (
    <span className="relative inline-flex">
      {trigger}
      {open ? (
        <span
          id={id}
          role="tooltip"
          className={cn(
            "pointer-events-none absolute left-1/2 z-50 w-max max-w-56 -translate-x-1/2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--primary)] px-2 py-1 text-xs text-[var(--on-primary)] shadow-[var(--shadow-soft)]",
            side === "top" ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          {content}
        </span>
      ) : null}
    </span>
  );
}
