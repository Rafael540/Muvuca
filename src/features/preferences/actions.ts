"use server";

import { logEvent } from "@/lib/observability/logger";
import { getUserOrNull } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { resolvedThemeSchema, type ResolvedTheme } from "./schemas";

export type SetThemeResult =
  | { status: "success" }
  | { status: "error"; message: string };

export async function setThemePreferenceAction(
  theme: ResolvedTheme,
): Promise<SetThemeResult> {
  const parsed = resolvedThemeSchema.safeParse(theme);
  if (!parsed.success) {
    return { status: "error", message: "Preferência de tema inválida." };
  }

  const user = await getUserOrNull();
  if (!user) {
    return { status: "error", message: "Sessão expirada. Entre novamente." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from("user_preferences").upsert(
    {
      owner_id: user.id,
      theme: parsed.data,
    },
    { onConflict: "owner_id" },
  );

  if (error) {
    logEvent({
      action: "preferences.theme",
      outcome: "error",
      errorCode: error.code ?? "upsert_failed",
    });
    return { status: "error", message: "Não foi possível salvar sua preferência." };
  }

  logEvent({ action: "preferences.theme", outcome: "success" });
  return { status: "success" };
}
