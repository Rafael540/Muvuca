"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function PrivateAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="space-y-4 py-8">
      <div className="space-y-1">
        <p className="type-pixel-label text-[var(--muted)]">Erro inesperado</p>
        <h1 className="type-display">Não foi possível abrir esta seção</h1>
      </div>
      <Alert variant="error" title="Ocorreu uma falha ao carregar os dados">
        Seus dados estão seguros. Tente novamente em instantes.
        {error.digest ? (
          <span className="type-meta mt-2 block text-xs text-[var(--muted)]">
            Código: {error.digest}
          </span>
        ) : null}
      </Alert>
      <div className="flex flex-wrap gap-2">
        <Button onClick={reset}>Tentar novamente</Button>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
        >
          Voltar à biblioteca
        </Link>
      </div>
    </section>
  );
}
