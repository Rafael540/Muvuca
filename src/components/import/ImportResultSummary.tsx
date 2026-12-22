"use client";

import type { ImportResult } from "@/features/import/schemas";

type ImportResultSummaryProps = {
  result: ImportResult;
};

export function ImportResultSummary({ result }: ImportResultSummaryProps) {
  const duplicates = result.skipped + result.associated;
  const rows = [
    { label: "Itens importados", value: result.imported },
    { label: "Tags criadas", value: result.tagsCreated },
    { label: "Duplicatas", value: duplicates, detail: `${result.skipped} puladas · ${result.associated} associadas` },
    { label: "Erros ignorados", value: result.rejected },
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
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-[var(--radius)] border border-[var(--border)] p-3"
          >
            <dt className="text-xs text-[var(--muted)]">{row.label}</dt>
            <dd className="text-2xl font-semibold" data-testid="import-result-count">
              {row.value}
            </dd>
            {"detail" in row && row.detail ? (
              <p className="mt-1 text-xs text-[var(--muted)]">{row.detail}</p>
            ) : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
