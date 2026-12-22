"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { signInAction, type SignInState } from "../actions";

const INITIAL_STATE: SignInState = { status: "idle" };

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(
    signInAction,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-describedby="login-feedback"
          aria-invalid={state.status === "error"}
          placeholder="voce@exemplo.com"
          className="h-11 w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)]"
        />
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Enviando..." : "Enviar link de acesso"}
      </Button>
      <p
        id="login-feedback"
        role={state.status === "error" ? "alert" : "status"}
        aria-live="polite"
        className={`min-h-5 text-sm ${
          state.status === "error" ? "text-[var(--danger)]" : "text-[var(--muted)]"
        }`}
      >
        {state.message ?? ""}
      </p>
    </form>
  );
}
