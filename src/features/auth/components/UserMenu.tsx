import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

type UserMenuProps = {
  email: string | null;
  signOutAction: () => void | Promise<void>;
};

export function UserMenu({ email, signOutAction }: UserMenuProps) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="hidden max-w-40 truncate text-[var(--muted)] xl:inline">
        {email ?? "Conta sem e-mail"}
      </span>
      <form action={signOutAction}>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          aria-label="Sair"
          className="w-8 px-0 sm:w-auto sm:px-3"
        >
          <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">Sair</span>
        </Button>
      </form>
    </div>
  );
}
