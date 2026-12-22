import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md space-y-4 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-sm">
        <p className="type-pixel-label text-[var(--muted)]">404</p>
        <h1 className="type-display text-[1.75rem]">Página não encontrada</h1>
        <p className="text-sm text-[var(--muted)]">
          Este endereço não existe ou foi movido.
        </p>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
        >
          Voltar para a biblioteca
        </Link>
      </div>
    </main>
  );
}
