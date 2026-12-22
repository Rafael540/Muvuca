"use client";

import { Moon, Sun } from "lucide-react";
import { useState, useTransition } from "react";

import { setThemePreferenceAction } from "@/features/preferences/actions";

type Theme = "light" | "dark";

export function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [, startTransition] = useTransition();

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `muvuca_theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    // Persistência por usuário (RLS). Cookie mantém resposta imediata/offline local.
    startTransition(() => {
      void setThemePreferenceAction(next);
    });
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label="Alternar tema"
      data-testid="theme-toggle"
      className="inline-flex h-10 w-10 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-0 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-muted)] active:bg-[var(--surface-muted)] sm:w-auto sm:px-3"
    >
      {isDark ? (
        <Sun aria-hidden="true" className="size-4" strokeWidth={1.75} />
      ) : (
        <Moon aria-hidden="true" className="size-4" strokeWidth={1.75} />
      )}
      <span className="hidden sm:inline">Tema</span>
    </button>
  );
}
