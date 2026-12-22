import { SearchCommand } from "@/components/search/SearchCommand";
import { parseLibrarySearchParams } from "@/features/search/page-params";
import { getTagTree } from "@/features/tags/tree-query";
import { requireUser } from "@/lib/security/auth-guard";

export const dynamic = "force-dynamic";

type LibraryPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    tag?: string | string[];
    exact?: string | string[];
    kind?: string | string[];
    favorite?: string | string[];
    archived?: string | string[];
    sort?: string | string[];
  }>;
};

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const params = parseLibrarySearchParams(await searchParams);
  await requireUser();
  const tree = await getTagTree();

  return (
    <SearchCommand
      tags={tree.status === "success" ? tree.tags : []}
      tagTreeError={tree.status === "error" ? tree.message : null}
      initialQuery={params.q}
      initialKind={params.kind}
      initialFavorite={params.favorite ?? false}
      initialArchived={params.archived ?? false}
      initialSort={params.sort ?? "recent"}
    />
  );
}
