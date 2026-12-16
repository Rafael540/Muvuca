"use client";

import { useState } from "react";

import {
  importPreviewSchema,
  importResultSchema,
  MAX_IMPORT_BYTES,
  type ImportDuplicate,
  type ImportPreview,
  type ImportResult,
} from "@/features/import/schemas";

import { ImportDropzone } from "./ImportDropzone";
import { ImportDuplicatesTable } from "./ImportDuplicatesTable";
import { ImportPreviewTree } from "./ImportPreviewTree";
import { ImportResultSummary } from "./ImportResultSummary";

type DuplicateDecision = "skip" | "associate";
type Step = 1 | 2 | 3 | 4;

const STEPS: Array<{ number: Step; label: string }> = [
  { number: 1, label: "Selecionar arquivo" },
  { number: 2, label: "Prévia e duplicatas" },
  { number: 3, label: "Confirmar" },
  { number: 4, label: "Relatório final" },
];

function extractErrorMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== "object") return null;
  const message = (error as { message?: unknown }).message;
  return typeof message === "string" && message.trim() !== "" ? message : null;
}

async function readJsonSafely(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function decisionFor(
  decisions: Record<string, DuplicateDecision>,
  duplicate: ImportDuplicate,
): DuplicateDecision {
  return decisions[duplicate.normalizedUrl] ?? "skip";
}

export function ImportStepper() {
  const [step, setStep] = useState<Step>(1);
  const [busy, setBusy] = useState(false);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [decisions, setDecisions] = useState<Record<string, DuplicateDecision>>({});
  const [result, setResult] = useState<ImportResult | null>(null);

  function resetImport() {
    setStep(1);
    setBusy(false);
    setProcessingLabel(null);
    setError(null);
    setSessionExpired(false);
    setPreview(null);
    setDecisions({});
    setResult(null);
  }

  async function handleFileSelected(file: File) {
    setError(null);
    setSessionExpired(false);

    if (!/\.html$/i.test(file.name)) {
      setError("Selecione um arquivo .html exportado pelos favoritos do navegador.");
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setError("Arquivo acima de 5 MB. Escolha um HTML de favoritos menor.");
      return;
    }

    setBusy(true);
    setProcessingLabel("Analisando arquivo com segurança...");
    try {
      const response = await fetch(
        `/api/import/preview?filename=${encodeURIComponent(file.name)}`,
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "text/html" },
          body: file,
        },
      );
      const payload = await readJsonSafely(response);
      if (!response.ok) {
        setError(
          extractErrorMessage(payload) ??
            "Não foi possível analisar o arquivo. Tente novamente.",
        );
        return;
      }

      const parsed = importPreviewSchema.safeParse(payload);
      if (!parsed.success) {
        setError("A prévia retornou dados inválidos. Tente novamente.");
        return;
      }

      const initialDecisions: Record<string, DuplicateDecision> = {};
      for (const duplicate of parsed.data.duplicates) {
        initialDecisions[duplicate.normalizedUrl] = "skip";
      }
      setDecisions(initialDecisions);
      setPreview(parsed.data);
      setStep(2);
    } catch {
      setError("Falha de rede ao enviar o arquivo. Tente novamente.");
    } finally {
      setBusy(false);
      setProcessingLabel(null);
    }
  }

  async function handleConfirm() {
    if (!preview || busy) return;

    setBusy(true);
    setProcessingLabel("Confirmando importação em lote...");
    setError(null);
    setSessionExpired(false);

    const duplicateDecisions = preview.duplicates.map((duplicate) => ({
      normalizedUrl: duplicate.normalizedUrl,
      decision: decisionFor(decisions, duplicate),
    }));

    try {
      const response = await fetch("/api/import/confirm", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: preview.sessionId,
          duplicateDecisions,
        }),
      });
      const payload = await readJsonSafely(response);

      if (!response.ok) {
        if (response.status === 409) setSessionExpired(true);
        setError(
          extractErrorMessage(payload) ??
            "Não foi possível concluir a importação. Nenhum item foi gravado; tente novamente.",
        );
        return;
      }

      const parsed = importResultSchema.safeParse(payload);
      if (!parsed.success) {
        setError(
          "A confirmação retornou dados inválidos. Gere uma nova prévia e tente novamente.",
        );
        return;
      }

      setResult(parsed.data);
      setStep(4);
    } catch {
      setError(
        "Falha de rede ao confirmar a importação. Nenhum item foi gravado; tente novamente.",
      );
    } finally {
      setBusy(false);
      setProcessingLabel(null);
    }
  }

  const duplicates = preview?.duplicates ?? [];
  const skipEstimate = duplicates.reduce(
    (total, duplicate) =>
      total +
      (decisionFor(decisions, duplicate) === "skip"
        ? duplicate.duplicateOccurrences
        : 0),
    0,
  );
  const associateEstimate = duplicates.reduce(
    (total, duplicate) =>
      total +
      (decisionFor(decisions, duplicate) === "associate"
        ? duplicate.duplicateOccurrences
        : 0),
    0,
  );

  return (
    <section
      aria-labelledby="import-title"
      aria-busy={busy}
      className="space-y-6"
    >
      <div className="space-y-1">
        <h2 id="import-title" className="text-xl font-semibold">
          Importar favoritos HTML
        </h2>
        <p className="text-sm text-[var(--muted)]">
          Envie o arquivo exportado pelo navegador, revise a prévia e confirme
          antes de gravar na biblioteca.
        </p>
      </div>

      <ol
        aria-label="Etapas da importação"
        className="grid gap-2 sm:grid-cols-4"
      >
        {STEPS.map((item) => {
          const isCurrent = step === item.number;
          return (
            <li
              key={item.number}
              aria-current={isCurrent ? "step" : undefined}
              className={`rounded-[var(--radius)] border p-3 text-sm ${
                isCurrent
                  ? "border-[var(--accent)] bg-[var(--surface)] font-semibold"
                  : "border-[var(--border)] text-[var(--muted)]"
              }`}
            >
              <span className="block text-xs uppercase">Etapa {item.number}</span>
              <span>{item.label}</span>
            </li>
          );
        })}
      </ol>

      {busy && processingLabel ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3 text-sm"
        >
          {processingLabel}
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="space-y-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm"
        >
          <p>{error}</p>
          {sessionExpired ? (
            <button
              type="button"
              onClick={resetImport}
              className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-1.5 font-medium"
            >
              Gerar nova prévia
            </button>
          ) : null}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <ImportDropzone busy={busy} onFileSelected={handleFileSelected} />
          <p className="text-xs text-[var(--muted)]">
            Nada é gravado nesta etapa. Scripts, atributos de evento e URLs
            inválidas são descartados na análise.
          </p>
        </div>
      ) : null}

      {step === 2 && preview ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Prévia da importação</h3>
            <p role="status" aria-live="polite" className="text-sm text-[var(--muted)]">
              {preview.stats.folders} pastas, {preview.stats.links} links válidos,{" "}
              {preview.stats.duplicates} duplicatas e {preview.stats.rejected}{" "}
              itens rejeitados.
            </p>
            {preview.warnings.length > 0 ? (
              <div
                role="note"
                className="space-y-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3 text-sm"
              >
                {preview.warnings.map((warning) => (
                  <p key={warning}>{warning}</p>
                ))}
              </div>
            ) : null}
            {preview.stats.rejected > 0 ? (
              <p className="text-sm text-[var(--muted)]">
                {preview.stats.rejected}{" "}
                {preview.stats.rejected === 1
                  ? "item foi rejeitado"
                  : "itens foram rejeitados"}{" "}
                por URL ausente, inválida ou insegura.
              </p>
            ) : null}
          </div>

          <section aria-labelledby="preview-tree-title" className="space-y-2">
            <h3 id="preview-tree-title" className="text-base font-semibold">
              Hierarquia de pastas e links
            </h3>
            <ImportPreviewTree
              folders={preview.tree.folders}
              links={preview.tree.links}
            />
          </section>

          <section aria-labelledby="duplicates-title" className="space-y-2">
            <h3 id="duplicates-title" className="text-base font-semibold">
              Duplicatas
            </h3>
            <ImportDuplicatesTable
              duplicates={preview.duplicates}
              decisions={decisions}
              onDecisionChange={(normalizedUrl, decision) =>
                setDecisions((current) => ({
                  ...current,
                  [normalizedUrl]: decision,
                }))
              }
            />
          </section>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetImport}
              disabled={busy}
              className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              Escolher outro arquivo
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(3);
              }}
              disabled={busy}
              className="rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] disabled:opacity-50"
            >
              Continuar para confirmação
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 && preview ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Confirmar importação</h3>
            <p className="text-sm text-[var(--muted)]">
              A gravação acontece em uma única transação. Se algo falhar, nenhuma
              tag ou item será gravado parcialmente.
            </p>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Novos links a importar", value: preview.stats.uniqueLinks },
              { label: "Duplicatas a pular", value: skipEstimate },
              { label: "Duplicatas a associar", value: associateEstimate },
              { label: "Itens rejeitados", value: preview.stats.rejected },
              { label: "Pastas na árvore", value: preview.stats.folders },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <dt className="text-xs text-[var(--muted)]">{item.label}</dt>
                <dd className="text-2xl font-semibold">{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setSessionExpired(false);
                setStep(2);
              }}
              disabled={busy}
              className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              Voltar à prévia
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={busy}
              className="rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] disabled:opacity-50"
            >
              {busy ? "Confirmando..." : "Confirmar importação"}
            </button>
          </div>
        </div>
      ) : null}

      {step === 4 && result ? (
        <div className="space-y-4">
          <ImportResultSummary result={result} />
          <button
            type="button"
            onClick={resetImport}
            className="rounded-[var(--radius)] border border-[var(--border)] px-4 py-2 text-sm font-medium"
          >
            Importar outro arquivo
          </button>
        </div>
      ) : null}
    </section>
  );
}
