"use client";

import { LogOut } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import type { SignOutState } from "@/features/auth/actions";

type UserMenuProps = {
  email: string | null;
  signOutAction: (previousState: SignOutState) => Promise<SignOutState>;
};

export function UserMenu({ email, signOutAction }: UserMenuProps) {
  const [state, formAction, pending] = useActionState(signOutAction, { status: "idle" });

  return (
    <div className="relative flex items-center gap-2 text-sm">
      <span className="hidden max-w-40 truncate text-[var(--muted)] xl:inline">
        {email ?? "Conta sem e-mail"}
      </span>
      <form action={formAction}>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          aria-label="Sair"
          disabled={pending}
          aria-busy={pending}
          className="w-8 px-0 sm:w-auto sm:px-3"
        >
          <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">Sair</span>
        </Button>
      </form>
      {pending ? <span role="status" className="sr-only">Encerrando sessão.</span> : null}
      {state.status === "error" ? (
        <p role="alert" className="absolute right-4 top-full z-50 mt-2 max-w-64 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--foreground)] shadow-[var(--shadow-soft)]">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
