"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen items-center justify-center bg-[var(--background)] px-5 py-12 text-[var(--foreground)]">
        <main className="w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6">
          <h1 className="text-xl font-semibold">Erro inesperado</h1>
          <p className="text-sm text-[var(--muted)]">
            Não foi possível exibir a Muvuca agora. Tente recarregar a página.
          </p>
          {error.digest ? (
            <p className="font-mono text-xs text-[var(--muted)]">
              Código: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)]"
          >
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}
