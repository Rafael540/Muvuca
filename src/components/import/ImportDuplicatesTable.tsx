"use client";

import type { ImportDuplicate } from "@/features/import/schemas";

type DuplicateDecision = "skip" | "associate";

type ImportDuplicatesTableProps = {
  duplicates: ImportDuplicate[];
  decisions: Record<string, DuplicateDecision>;
  onDecisionChange: (normalizedUrl: string, decision: DuplicateDecision) => void;
};

export function ImportDuplicatesTable({
  duplicates,
  decisions,
  onDecisionChange,
}: ImportDuplicatesTableProps) {
  if (duplicates.length === 0) {
    return (
      <p className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--muted)]">
        Nenhuma duplicata encontrada. Todos os links válidos serão importados.
      </p>
    );
  }

  return (
    <div
      tabIndex={0}
      aria-label="Tabela de duplicatas detectadas"
      className="max-h-96 overflow-auto rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]"
    >
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">
          Duplicatas detectadas e decisão por URL normalizada
        </caption>
        <thead>
          <tr className="border-b border-[var(--border)]">
            <th scope="col" className="p-3 font-medium">
              Item
            </th>
            <th scope="col" className="p-3 font-medium">
              Situação
            </th>
            <th scope="col" className="p-3 font-medium">
              Decisão
            </th>
          </tr>
        </thead>
        <tbody>
          {duplicates.map((duplicate) => {
            const decision = decisions[duplicate.normalizedUrl] ?? "skip";
            const radioName = `duplicate-${duplicate.normalizedUrl}`;
            const isExisting = duplicate.existingItemId !== null;
            return (
              <tr
                key={duplicate.normalizedUrl}
                className="border-b border-[var(--border)] align-top last:border-b-0"
                data-testid="duplicate-row"
              >
                <td className="p-3">
                  <span className="block font-medium">{duplicate.title}</span>
                  <span className="block break-all text-xs text-[var(--muted)]">
                    {duplicate.url}
                  </span>
                </td>
                <td className="p-3 text-xs text-[var(--muted)]">
                  {isExisting ? (
                    <>
                      Já existe na biblioteca
                      {duplicate.existingItemTitle ? (
                        <span className="block font-medium text-[var(--foreground)]">
                          {duplicate.existingItemTitle}
                        </span>
                      ) : null}
                      <span className="block">
                        {duplicate.duplicateOccurrences}{" "}
                        {duplicate.duplicateOccurrences === 1
                          ? "ocorrência duplicada"
                          : "ocorrências duplicadas"}
                      </span>
                    </>
                  ) : (
                    <>
                      Repetido no arquivo
                      <span className="block">
                        {duplicate.occurrenceCount} ocorrências da mesma URL
                      </span>
                    </>
                  )}
                </td>
                <td className="p-3">
                  <div
                    role="radiogroup"
                    aria-label={`Decisão para ${duplicate.title}`}
                    className="space-y-2"
                  >
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name={radioName}
                        value="skip"
                        checked={decision === "skip"}
                        onChange={() => onDecisionChange(duplicate.normalizedUrl, "skip")}
                      />
                      <span>Pular (padrão)</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name={radioName}
                        value="associate"
                        checked={decision === "associate"}
                        onChange={() =>
                          onDecisionChange(duplicate.normalizedUrl, "associate")
                        }
                      />
                      <span>
                        {isExisting
                          ? "Associar novas tags ao item existente"
                          : "Associar novas tags ao item importado"}
                      </span>
                    </label>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
