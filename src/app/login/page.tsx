import { redirect } from "next/navigation";

import { LoginForm } from "@/features/auth/components/LoginForm";
import { safeRedirect } from "@/lib/security/redirect";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeRedirect(params.next, "/");

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect(next);

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
        <p className="type-pixel-label text-[var(--muted)]">Acesso por e-mail</p>
        <h1 className="type-display mt-1 text-[1.75rem] sm:text-[2.25rem]">
          Entrar na Muvuca
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Envie um link de acesso. Sem senha, sem enumeração de contas.
        </p>
        {params.error ? (
          <p
            role="alert"
            className="mt-6 rounded-[var(--radius-md)] border border-[color:color-mix(in_srgb,var(--danger)_35%,var(--border))] bg-[color:color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2 text-sm text-[var(--foreground)]"
          >
            Link inválido ou expirado. Solicite um novo acesso.
          </p>
        ) : null}
        <LoginForm next={next} />
      </div>
    </main>
  );
}
