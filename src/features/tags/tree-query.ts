import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { z } from "zod";

import { fetchTagOptions } from "@/features/search/query";
import type { SearchTag } from "@/features/search/schemas";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const TAG_TREE_ERROR = "Não foi possível carregar as tags. Tente novamente.";

const treeRowSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  color: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  parent_id: z.string().uuid().nullable().optional(),
  depth: z.number().int().min(0).max(5).optional(),
  exact_count: z.number().int().min(0).optional(),
  rollup_count: z.number().int().min(0).optional(),
});

export type TagTreeResult =
  | { status: "success"; tags: SearchTag[] }
  | { status: "error"; message: string };

export async function fetchTagTree(
  supabase: SupabaseClient,
): Promise<TagTreeResult> {
  const { data, error } = await supabase.rpc("list_tag_tree");
  if (error) {
    // Migration 0008 pode ainda não estar aplicada: mantém a navegação com a
    // consulta anterior, sem contadores de rollup, em vez de quebrar a galeria.
    if (error.code === "PGRST202") {
      try {
        const fallback = await fetchTagOptions(supabase);
        return { status: "success", tags: fallback };
      } catch {
        return { status: "error", message: TAG_TREE_ERROR };
      }
    }
    return { status: "error", message: TAG_TREE_ERROR };
  }

  const parsed = z.array(treeRowSchema).safeParse(data ?? []);
  if (!parsed.success) return { status: "error", message: TAG_TREE_ERROR };

  const tags: SearchTag[] = parsed.data.map((row) => ({
    id: row.id,
    name: row.name,
    ...(typeof row.color === "string" ? { color: row.color } : {}),
    ...(row.description !== undefined ? { description: row.description } : {}),
    ...(row.parent_id !== undefined ? { parent_id: row.parent_id } : {}),
    ...(row.depth !== undefined ? { depth: row.depth } : {}),
    ...(row.exact_count !== undefined ? { exact_count: row.exact_count } : {}),
    ...(row.rollup_count !== undefined ? { rollup_count: row.rollup_count } : {}),
  }));

  return { status: "success", tags };
}

/** Uma consulta por requisição, compartilhada entre layout e páginas do shell. */
export const getTagTree = cache(async (): Promise<TagTreeResult> => {
  try {
    const supabase = await createServerSupabaseClient();
    return await fetchTagTree(supabase);
  } catch {
    return { status: "error", message: TAG_TREE_ERROR };
  }
});
