"use server";

import { redirect } from "next/navigation";

import { getPublicEnv } from "@/lib/env";
import { logEvent } from "@/lib/observability/logger";
import { safeRedirect } from "@/lib/security/redirect";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { signInSchema } from "./schemas";

export type SignInState = {
  status: "idle" | "sent" | "error";
  message?: string;
};

const GENERIC_ERROR =
  "Não foi possível enviar o link de acesso. Tente novamente em instantes.";

export async function signInAction(
  _previousState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Informe um e-mail válido para receber o link de acesso.",
    };
  }

  const next = safeRedirect(parsed.data.next, "/");
  const env = getPublicEnv();
  const emailRedirectTo = `${env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo },
  });

  if (error) {
    logEvent({
      action: "auth.sign_in",
      outcome: "error",
      errorCode: error.code,
    });
    return { status: "error", message: GENERIC_ERROR };
  }

  logEvent({ action: "auth.sign_in", outcome: "success" });
  return {
    status: "sent",
    message: "Enviamos um link de acesso. Confira seu e-mail.",
  };
}

export type SignOutState = {
  status: "idle" | "error";
  message?: string;
};

export async function signOutAction(
  _previousState: SignOutState,
): Promise<SignOutState> {
  void _previousState;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signOut();
  logEvent({
    action: "auth.sign_out",
    outcome: error ? "error" : "success",
    errorCode: error?.code,
  });
  if (error) {
    return {
      status: "error",
      message: "Não foi possível encerrar a sessão. Tente novamente.",
    };
  }
  redirect("/login");
}
