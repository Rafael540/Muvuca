import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import {
  searchKindSchema,
  type SearchFilters,
  type SearchItem,
  type SearchSort,
  type SearchTag,
} from "./schemas";

export type SearchResult = {
  items: SearchItem[];
  total: number;
  nextCursor: string | null;
};

const cursorBaseSchema = z.object({
  v: z.literal(1),
  id: z.string().uuid(),
});

const cursorPayloadSchema = z.discriminatedUnion("sort", [
  cursorBaseSchema.extend({
    sort: z.literal("recent"),
    createdAt: z.string().min(1),
  }),
  cursorBaseSchema.extend({
    sort: z.literal("updated"),
    updatedAt: z.string().min(1),
  }),
  cursorBaseSchema.extend({
    sort: z.literal("title"),
    title: z.string().min(1).max(200),
  }),
]);

export type CursorPayload = z.infer<typeof cursorPayloadSchema>;

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeCursor(
  token: string,
  expectedSort?: SearchSort,
): CursorPayload | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parsed = cursorPayloadSchema.parse(JSON.parse(decoded));
    if (expectedSort && parsed.sort !== expectedSort) return null;
    return parsed;
  } catch {
    return null;
  }
}

export type SearchRpcArgs = {
  p_query: string | null;
  p_kind: "link" | "prompt" | null;
  p_favorite: boolean | null;
  p_archived: boolean;
  p_tag_id: string | null;
  p_tag_exact: boolean;
  p_sort: SearchSort;
  p_limit: number;
  p_cursor_created_at: string | null;
  p_cursor_updated_at: string | null;
  p_cursor_title: string | null;
  p_cursor_id: string | null;
};

export function buildSearchRpcArgs(
  filters: SearchFilters,
  cursor: CursorPayload | null,
): SearchRpcArgs {
  if (cursor && cursor.sort !== filters.sort) {
    throw new Error("cursor_sort_mismatch");
  }

  return {
    p_query: filters.q ? filters.q : null,
    p_kind: filters.kind ?? null,
    p_favorite: filters.favorite ?? null,
    p_archived: filters.archived,
    p_tag_id: filters.tagId ?? null,
    p_tag_exact: filters.tagExact,
    p_sort: filters.sort,
    p_limit: filters.limit + 1,
    p_cursor_created_at:
      cursor && cursor.sort === "recent" ? cursor.createdAt : null,
    p_cursor_updated_at:
      cursor && cursor.sort === "updated" ? cursor.updatedAt : null,
    p_cursor_title: cursor && cursor.sort === "title" ? cursor.title : null,
    p_cursor_id: cursor ? cursor.id : null,
  };
}

const tagSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().optional(),
  parent_id: z.string().nullable().optional(),
  depth: z.number().int().optional(),
});

const rpcRowSchema = z.object({
  id: z.string().uuid(),
  kind: searchKindSchema,
  title: z.string(),
  description: z.string().nullable(),
  url: z.string().nullable(),
  domain: z.string().nullable(),
  favorite: z.boolean(),
  archived_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  prompt_preview: z.string().nullable(),
  tags: z.array(tagSchema).nullable(),
  total_count: z.coerce.number().int(),
});

type RpcRow = z.infer<typeof rpcRowSchema>;

export async function runSearchQuery(
  supabase: SupabaseClient,
  filters: SearchFilters,
  cursor: CursorPayload | null,
): Promise<SearchResult> {
  const args = buildSearchRpcArgs(filters, cursor);
  const { data, error } = await supabase.rpc("search_items", args);

  if (error) throw new Error(error.message || "search_query_failed");

  const rawRows = (data ?? []) as unknown[];
  const rawTotal = rawRows[0];
  const total =
    rawTotal &&
    typeof rawTotal === "object" &&
    "total_count" in rawTotal
      ? z.coerce.number().int().parse(rawTotal.total_count)
      : 0;

  const itemRows: RpcRow[] = [];
  for (const rawRow of rawRows) {
    if (
      !rawRow ||
      typeof rawRow !== "object" ||
      (rawRow as { id?: unknown }).id == null
    ) {
      continue;
    }
    itemRows.push(rpcRowSchema.parse(rawRow));
  }

  const hasMore = itemRows.length > filters.limit;
  const pageRows = hasMore ? itemRows.slice(0, filters.limit) : itemRows;
  const lastRow = pageRows[pageRows.length - 1];

  const items: SearchItem[] = pageRows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    url: row.url,
    domain: row.domain,
    favorite: row.favorite,
    archived_at: row.archived_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    prompt_preview: row.prompt_preview ?? "",
    tags: row.tags ?? [],
  }));

  let nextCursor: string | null = null;
  if (hasMore && lastRow) {
    if (filters.sort === "recent") {
      nextCursor = encodeCursor({
        v: 1,
        sort: "recent",
        createdAt: lastRow.created_at,
        id: lastRow.id,
      });
    } else if (filters.sort === "updated") {
      nextCursor = encodeCursor({
        v: 1,
        sort: "updated",
        updatedAt: lastRow.updated_at,
        id: lastRow.id,
      });
    } else {
      nextCursor = encodeCursor({
        v: 1,
        sort: "title",
        title: lastRow.title,
        id: lastRow.id,
      });
    }
  }

  return { items, total, nextCursor };
}

export async function fetchTagOptions(
  supabase: SupabaseClient,
): Promise<SearchTag[]> {
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, color, parent_id, depth")
    .order("depth", { ascending: true })
    .order("name", { ascending: true })
    .limit(200);

  if (error) throw new Error(error.message || "tag_options_failed");

  const parsed = z.array(tagSchema).safeParse(data ?? []);
  if (!parsed.success) return [];
  // Stable tree-ish order for UI (depth then name keeps siblings grouped by level; good enough for sidebar).
  return parsed.data;
}
