import { cookies } from "next/headers";

import { AppShell } from "@/components/layout/AppShell";
import { signOutAction } from "@/features/auth/actions";
import { getThemePreference } from "@/features/preferences/queries";
import { getTagTree } from "@/features/tags/tree-query";
import { requireUser } from "@/lib/security/auth-guard";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get("muvuca_theme")?.value;
  const storedTheme = await getThemePreference();
  const initialTheme =
    storedTheme === "dark" || storedTheme === "light"
      ? storedTheme
      : cookieTheme === "dark"
        ? "dark"
        : "light";

  const tree = await getTagTree();

  return (
    <AppShell
      userEmail={user.email ?? null}
      initialTheme={initialTheme}
      tags={tree.status === "success" ? tree.tags : []}
      tagTreeError={tree.status === "error" ? tree.message : null}
      signOutAction={signOutAction}
    >
      {children}
    </AppShell>
  );
}
