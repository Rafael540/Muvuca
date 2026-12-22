import "server-only";

import { getUserOrNull } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import type { ThemePreference } from "./schemas";

export async function getThemePreference(): Promise<ThemePreference | null> {
  const user = await getUserOrNull();
  if (!user) return null;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .select("theme")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error || !data) return null;
  if (data.theme === "light" || data.theme === "dark" || data.theme === "system") {
    return data.theme;
  }
  return null;
}
