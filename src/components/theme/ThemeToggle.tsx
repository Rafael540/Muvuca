"use client";

import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState, useTransition } from "react";

import { setThemePreferenceAction } from "@/features/preferences/actions";

type Theme = "light" | "dark";

export function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [saveError, setSaveError] = useState(false);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = initialTheme;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `muvuca_theme=${initialTheme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  }, [initialTheme]);

  function toggleTheme() {
    if (isPending) return;
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setSaveError(false);
    document.documentElement.dataset.theme = next;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `muvuca_theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    // Persistência por usuário (RLS). Cookie mantém resposta imediata/offline local.
    startTransition(async () => {
      try {
        const result = await setThemePreferenceAction(next);
        setSaveError(result.status === "error");
      } catch {
        setSaveError(true);
      }
    });
  }

  const isDark = theme === "dark";

  return (
    <div className="relative">
      <button
      type="button"
      onClick={toggleTheme}
      disabled={isPending}
      aria-pressed={isDark}
      aria-label="Alternar tema"
      aria-describedby={saveError ? "theme-save-error" : undefined}
      aria-busy={isPending}
      data-testid="theme-toggle"
      className="inline-flex h-10 w-10 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-0 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] active:bg-[var(--surface-muted)] disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:px-3"
    >
      {isDark ? (
        <Sun aria-hidden="true" className="size-4" strokeWidth={1.75} />
      ) : (
        <Moon aria-hidden="true" className="size-4" strokeWidth={1.75} />
      )}
      <span className="hidden sm:inline">Tema</span>
      </button>
      {isPending ? <span role="status" className="sr-only">Salvando tema na sua conta.</span> : null}
      {saveError ? (
        <p
          id="theme-save-error"
          role="alert"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--foreground)] shadow-[var(--shadow-soft)]"
        >
          O tema mudou nesta sessão, mas não foi salvo na sua conta. Tente alterná-lo novamente.
        </p>
      ) : null}
    </div>
  );
}
