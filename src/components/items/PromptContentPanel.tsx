"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

type PromptContentPanelProps = {
  content: string | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onCopy: (content: string) => Promise<void>;
};

export function PromptContentPanel({
  content,
  loading,
  error,
  onRetry,
  onCopy,
}: PromptContentPanelProps) {
  const [copyResult, setCopyResult] = useState<{
    content: string;
    status: "copied" | "error";
  } | null>(null);

  async function copyContent() {
    if (content === null || loading || error) return;
    try {
      await onCopy(content);
      setCopyResult({ content, status: "copied" });
    } catch {
      setCopyResult({ content, status: "error" });
    }
  }

  return (
    <section aria-label="Conteúdo do prompt" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--muted)]">Conteúdo do prompt</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={copyContent}
          disabled={loading || error || content === null}
        >
          Copiar prompt
        </Button>
      </div>
      {loading ? (
        <p role="status" className="type-meta text-[var(--muted)]">Carregando conteúdo completo...</p>
      ) : error ? (
        <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border)] p-3">
          <p role="alert" className="text-sm text-[var(--danger)]">Não foi possível carregar o conteúdo completo.</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>Tentar novamente</Button>
        </div>
      ) : content !== null ? (
        <pre
          aria-label="Texto completo do prompt"
          className="max-h-[50vh] overflow-auto whitespace-pre-wrap break-words rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--background)] p-3 font-mono text-sm"
        >
          {content}
        </pre>
      ) : null}
      {copyResult?.content === content && copyResult.status === "copied" ? <p role="status" className="type-meta text-[var(--link)]">Prompt copiado.</p> : null}
      {copyResult?.content === content && copyResult.status === "error" ? <p role="alert" className="type-meta text-[var(--danger)]">Não foi possível copiar o prompt.</p> : null}
    </section>
  );
}
