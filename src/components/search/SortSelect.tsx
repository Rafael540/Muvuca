"use client";

import { useId } from "react";

import type { SearchSort } from "@/features/search/schemas";

type SortSelectProps = {
  value: SearchSort;
  disabled?: boolean;
  onChange: (value: SearchSort) => void;
};

const SORT_OPTIONS: { value: SearchSort; label: string }[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "updated", label: "Atualizados recentemente" },
  { value: "title", label: "Título (A–Z)" },
];

export function SortSelect({ value, disabled = false, onChange }: SortSelectProps) {
  const selectId = useId();

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={selectId}
        className="text-xs font-medium text-[var(--muted)]"
      >
        Ordenar por
      </label>
      <select
        id={selectId}
        className="h-10 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)]"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.value;
          if (next === "recent" || next === "updated" || next === "title") {
            onChange(next);
          }
        }}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
