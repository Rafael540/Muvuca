import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import {
  IMPORT_SESSION_TTL_SECONDS,
  importDuplicateSchema,
  importPreviewSchema,
  importStatsSchema,
  importTreeSchema,
  type ImportDuplicate,
  type ImportPreview,
  type ImportStats,
  type ImportTree,
} from "./schemas";
import { ImportParseError, parseBookmarksHtml } from "./parser";

export type ImportServiceErrorCode =
  | "parse_failed"
  | "file_too_large"
  | "node_limit_exceeded"
  | "nesting_limit_exceeded"
  | "empty_file"
  | "lookup_failed"
  | "session_create_failed"
  | "session_invalid"
  | "invalid_payload"
  | "confirm_failed";

export class ImportServiceError extends Error {
  readonly code: ImportServiceErrorCode;

  constructor(code: ImportServiceErrorCode) {
    super(code);
    this.name = "ImportServiceError";
    this.code = code;
  }
}

export type PreviewImportInput = {
  sessionId: string;
  expiresAt: string;
  tree: ImportTree;
  duplicates: ImportDuplicate[];
  stats: ImportStats;
  warnings: string[];
};

const EXISTING_ITEMS_CHUNK_MAX_ITEMS = 100;
const EXISTING_ITEMS_CHUNK_MAX_QUERY_BYTES = 6000;

function chunkUrlsForQuery(urls: string[]): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentBytes = 0;

  for (const url of urls) {
    const encodedSize = encodeURIComponent(url).length + 3; // quotes/comma overhead
    if (
      current.length > 0 &&
      (current.length >= EXISTING_ITEMS_CHUNK_MAX_ITEMS ||
        currentBytes + encodedSize > EXISTING_ITEMS_CHUNK_MAX_QUERY_BYTES)
    ) {
      chunks.push(current);
      current = [];
      currentBytes = 0;
    }
    current.push(url);
    currentBytes += encodedSize;
  }

  if (current.length > 0) chunks.push(current);
  return chunks;
}

const existingItemSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  normalized_url: z.string(),
});

const sessionRowSchema = z.object({
  id: z.string().uuid(),
  expires_at: z.string().min(1),
});

function buildDuplicateEntries(
  tree: ImportTree,
  existingByNormalizedUrl: Map<string, { id: string; title: string }>,
): { duplicates: ImportDuplicate[]; uniqueNewLinks: number } {
  type Group = {
    normalizedUrl: string;
    url: string;
    title: string;
    occurrenceCount: number;
  };
  const groups = new Map<string, Group>();

  for (const link of tree.links) {
    const group = groups.get(link.normalizedUrl);
    if (group) {
      group.occurrenceCount += 1;
    } else {
      groups.set(link.normalizedUrl, {
        normalizedUrl: link.normalizedUrl,
        url: link.url,
        title: link.title,
        occurrenceCount: 1,
      });
    }
  }

  const duplicates: ImportDuplicate[] = [];
  let uniqueNewLinks = 0;

  for (const group of groups.values()) {
    const existing = existingByNormalizedUrl.get(group.normalizedUrl);
    let duplicateOccurrences: number;

    if (existing) {
      duplicateOccurrences = group.occurrenceCount;
    } else {
      uniqueNewLinks += 1;
      duplicateOccurrences = group.occurrenceCount - 1;
      if (duplicateOccurrences <= 0) continue;
    }

    duplicates.push({
      normalizedUrl: group.normalizedUrl,
      url: group.url,
      title: group.title,
      occurrenceCount: group.occurrenceCount,
      duplicateOccurrences,
      existingItemId: existing?.id ?? null,
      existingItemTitle: existing?.title ?? null,
    });
  }

  return { duplicates, uniqueNewLinks };
}

async function findExistingItems(
  supabase: SupabaseClient,
  userId: string,
  normalizedUrls: string[],
): Promise<Map<string, { id: string; title: string }>> {
  const result = new Map<string, { id: string; title: string }>();
  for (const chunk of chunkUrlsForQuery(normalizedUrls)) {
    const { data, error } = await supabase
      .from("items")
      .select("id, title, normalized_url")
      .eq("owner_id", userId)
      .eq("kind", "link")
      .in("normalized_url", chunk);

    if (error) {
      throw new ImportServiceError("lookup_failed");
    }

    for (const rawRow of Array.isArray(data) ? data : []) {
      const parsed = existingItemSchema.safeParse(rawRow);
      if (!parsed.success) {
        throw new ImportServiceError("lookup_failed");
      }
      result.set(parsed.data.normalized_url, {
        id: parsed.data.id,
        title: parsed.data.title.slice(0, 200),
      });
    }
  }
  return result;
}

export async function createImportPreview(
  supabase: SupabaseClient,
  userId: string,
  html: string,
): Promise<ImportPreview> {
  let parsed;
  try {
    parsed = parseBookmarksHtml(html);
  } catch (error) {
    if (error instanceof ImportParseError) {
      throw new ImportServiceError(error.code);
    }
    throw new ImportServiceError("parse_failed");
  }

  const treeResult = importTreeSchema.safeParse(parsed.tree);
  if (!treeResult.success) {
    throw new ImportServiceError("parse_failed");
  }
  const tree = treeResult.data;

  const uniqueNormalizedUrls = Array.from(
    new Set(tree.links.map((link) => link.normalizedUrl)),
  );
  const existingByNormalizedUrl = await findExistingItems(
    supabase,
    userId,
    uniqueNormalizedUrls,
  );
  const { duplicates, uniqueNewLinks } = buildDuplicateEntries(
    tree,
    existingByNormalizedUrl,
  );

  const duplicateOccurrences = duplicates.reduce(
    (total, duplicate) => total + duplicate.duplicateOccurrences,
    0,
  );

  const statsResult = importStatsSchema.safeParse({
    folders: tree.folders.length,
    links: tree.links.length,
    uniqueLinks: uniqueNewLinks,
    duplicates: duplicateOccurrences,
    rejected: tree.rejected.length,
    flattenedFolders: parsed.stats.flattenedFolders,
  });
  if (!statsResult.success) {
    throw new ImportServiceError("parse_failed");
  }
  const stats = statsResult.data;

  const warnings: string[] = [];
  if (stats.flattenedFolders > 0) {
    warnings.push(
      `${stats.flattenedFolders} ${
        stats.flattenedFolders === 1 ? "pasta foi achatada" : "pastas foram achatadas"
      } no nível 5 de profundidade.`,
    );
  }

  const expiresAt = new Date(
    Date.now() + IMPORT_SESSION_TTL_SECONDS * 1000,
  ).toISOString();

  const { data, error } = await supabase
    .from("import_sessions")
    .insert({
      owner_id: userId,
      status: "pending",
      parsed_tree: tree,
      stats,
      expires_at: expiresAt,
    })
    .select("id, expires_at")
    .single();

  if (error) {
    throw new ImportServiceError("session_create_failed");
  }

  const sessionRow = sessionRowSchema.safeParse(data);
  if (!sessionRow.success) {
    throw new ImportServiceError("session_create_failed");
  }

  return importPreviewSchema.parse({
    sessionId: sessionRow.data.id,
    expiresAt: sessionRow.data.expires_at,
    tree,
    duplicates: importDuplicateSchema.array().parse(duplicates),
    stats,
    warnings,
  });
}
