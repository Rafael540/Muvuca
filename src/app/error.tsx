"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md space-y-5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
        <p className="type-pixel-label text-[var(--muted)]">Erro inesperado</p>
        <h1 className="type-display text-[1.75rem]">Algo saiu do lugar</h1>
        <Alert variant="error" title="Não foi possível carregar esta página">
          Tente novamente em instantes. Se o problema continuar, volte à biblioteca.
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
            Ir para a biblioteca
          </Link>
        </div>
      </div>
    </main>
  );
}
