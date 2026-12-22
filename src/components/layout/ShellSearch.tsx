"use client";

import { useSearchParams } from "next/navigation";
import { useId } from "react";

type ShellSearchProps = {
  ariaLabel: string;
  className?: string;
};

export function ShellSearch({ ariaLabel, className }: ShellSearchProps) {
  const inputId = useId();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  return (
    <form
      action="/"
      method="get"
      role="search"
      className={
        className ??
        "group flex h-10 w-full max-w-md items-stretch rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus-ring)]"
      }
    >
      <label htmlFor={inputId} className="sr-only">
        {ariaLabel}
      </label>
      <input
        key={initialQuery}
        id={inputId}
        type="search"
        name="q"
        defaultValue={initialQuery}
        maxLength={120}
        autoComplete="off"
        placeholder="Buscar no Muvuca"
        className="min-w-0 flex-1 rounded-l-[var(--radius-md)] bg-transparent px-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus-visible:outline-none"
      />
      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-r-[var(--radius-md)] border-l border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--border)]"
      >
        Buscar
      </button>
    </form>
  );
}
