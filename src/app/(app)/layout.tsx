import { cookies } from "next/headers";

import { AppShell } from "@/components/layout/AppShell";
import { signOutAction } from "@/features/auth/actions";
import { fetchTagOptions } from "@/features/search/query";
import type { SearchTag } from "@/features/search/schemas";
import { requireUser } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const cookieStore = await cookies();
  const initialTheme =
    cookieStore.get("muvuca_theme")?.value === "dark" ? "dark" : "light";

  const supabase = await createServerSupabaseClient();
  let tags: SearchTag[] = [];
  try {
    tags = await fetchTagOptions(supabase);
  } catch {
    tags = [];
  }

  return (
    <AppShell
      userEmail={user.email ?? null}
      initialTheme={initialTheme}
      tags={tags}
      signOutAction={signOutAction}
    >
      {children}
    </AppShell>
  );
}
