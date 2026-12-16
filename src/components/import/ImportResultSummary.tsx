"use client";

import type { ImportResult } from "@/features/import/schemas";

type ImportResultSummaryProps = {
  result: ImportResult;
};

export function ImportResultSummary({ result }: ImportResultSummaryProps) {
  const rows = [
    { label: "Links importados", value: result.imported },
    { label: "Duplicatas puladas", value: result.skipped },
    { label: "Duplicatas associadas a itens", value: result.associated },
    { label: "Itens rejeitados", value: result.rejected },
    { label: "Tags criadas", value: result.tagsCreated },
  ];

  return (
    <section
      aria-labelledby="import-result-title"
      className="space-y-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div role="status" aria-live="polite" aria-atomic="true">
        <h2 id="import-result-title" className="text-lg font-semibold">
          Importação concluída
        </h2>
        <p className="text-sm text-[var(--muted)]">
          Relatório final da importação em lote.
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-[var(--radius)] border border-[var(--border)] p-3"
          >
            <dt className="text-xs text-[var(--muted)]">{row.label}</dt>
            <dd className="text-2xl font-semibold" data-testid="import-result-count">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
