import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { UserMenu } from "@/features/auth/components/UserMenu";
import type { SignOutState } from "@/features/auth/actions";
import type { SearchTag } from "@/features/search/schemas";

import { AppSidebarNav } from "./AppSidebarNav";
import { MobileMenu } from "./MobileMenu";
import { PageTransition } from "./PageTransition";
import { ShellSearch } from "./ShellSearch";

type AppShellProps = {
  children: React.ReactNode;
  userEmail: string | null;
  initialTheme: "light" | "dark";
  tags: SearchTag[];
  tagTreeError?: string | null;
  signOutAction: (previousState: SignOutState) => Promise<SignOutState>;
};

export function AppShell({
  children,
  userEmail,
  initialTheme,
  tags,
  tagTreeError,
  signOutAction,
}: AppShellProps) {
  return (
    <div className="min-h-screen">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--foreground)]"
      >
        Pular para o conteúdo principal
      </a>
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="app-container flex h-16 items-center gap-2">
          <Link
            href="/"
            className="mr-1 inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] text-lg font-semibold tracking-tight"
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-[var(--accent)]"
            />
            Muvuca
          </Link>

          <MobileMenu tags={tags} errorMessage={tagTreeError} />

          <div className="mx-auto hidden w-full max-w-md px-4 md:flex">
            <Suspense fallback={null}>
              <ShellSearch ariaLabel="Buscar no Muvuca" />
            </Suspense>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              href="/importar"
              aria-label="Adicionar favoritos"
              className="inline-flex h-10 w-10 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent)] px-0 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] active:bg-[var(--accent-hover)] sm:w-auto sm:px-3"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
              <span className="hidden sm:inline">Adicionar</span>
            </Link>
            <ThemeToggle initialTheme={initialTheme} />
            <UserMenu email={userEmail} signOutAction={signOutAction} />
          </div>
        </div>
      </header>

      <div className="app-container flex gap-6 py-6 lg:gap-8 lg:py-8">
        <aside className="hidden w-[248px] shrink-0 lg:block">
          <div className="sticky top-24">
            <Suspense fallback={null}>
              <AppSidebarNav tags={tags} errorMessage={tagTreeError} />
            </Suspense>
          </div>
        </aside>
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="min-w-0 flex-1"
        >
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
