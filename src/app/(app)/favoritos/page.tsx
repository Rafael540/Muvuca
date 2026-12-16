import { SearchCommand } from "@/components/search/SearchCommand";
import { parseLibrarySearchParams } from "@/features/search/page-params";
import { fetchTagOptions } from "@/features/search/query";
import type { SearchTag } from "@/features/search/schemas";
import { requireUser } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type FavoritesPageProps = {
  searchParams: Promise<{ q?: string | string[]; tag?: string | string[] }>;
};

export default async function FavoritesPage({
  searchParams,
}: FavoritesPageProps) {
  const params = parseLibrarySearchParams(await searchParams);
  await requireUser();
  const supabase = await createServerSupabaseClient();
  let tags: SearchTag[] = [];
  try {
    tags = await fetchTagOptions(supabase);
  } catch {
    tags = [];
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <p className="type-pixel-label text-[var(--muted)]">Sua seleção</p>
        <h1 className="type-display">Favoritos</h1>
      </div>
      <SearchCommand
        tags={tags}
        initialFavorite
        initialQuery={params.q}
        initialTagId={params.tag}
      />
    </section>
  );
}
