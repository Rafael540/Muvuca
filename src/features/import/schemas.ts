import { z } from "zod";

import {
  MAX_IMPORT_URL_LENGTH,
} from "./url";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_NODES = 25000;
export const MAX_TAG_DEPTH = 5;
export const MAX_PARSER_NESTING = 64;
export const MAX_FOLDER_NAME_LENGTH = 80;
export const MAX_LINK_TITLE_LENGTH = 200;
export const MAX_DUPLICATE_DECISIONS = 25000;
export const IMPORT_SESSION_TTL_SECONDS = 15 * 60;
export const MAX_CONFIRM_BODY_BYTES = 256 * 1024;

export const importRejectedReasonSchema = z.enum([
  "missing_url",
  "unsafe_url",
  "invalid_url",
]);
export type ImportRejectedReason = z.infer<typeof importRejectedReasonSchema>;

export const importFolderSchema = z
  .object({
    key: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/),
    name: z.string().min(1).max(MAX_FOLDER_NAME_LENGTH),
    parentKey: z.string().min(1).max(64).nullable(),
    depth: z.number().int().min(0).max(MAX_TAG_DEPTH),
  })
  .strict();
export type ImportFolder = z.infer<typeof importFolderSchema>;

export const importLinkSchema = z
  .object({
    title: z.string().min(1).max(MAX_LINK_TITLE_LENGTH),
    url: z.string().min(1).max(MAX_IMPORT_URL_LENGTH).regex(/^https?:\/\//i),
    folderKey: z.string().min(1).max(64).nullable(),
    normalizedUrl: z.string().min(1).max(MAX_IMPORT_URL_LENGTH),
    domain: z.string().min(1).max(512),
  })
  .strict();
export type ImportLink = z.infer<typeof importLinkSchema>;

export const importRejectedSchema = z
  .object({
    reason: importRejectedReasonSchema,
  })
  .strict();
export type ImportRejected = z.infer<typeof importRejectedSchema>;

export const importTreeSchema = z
  .object({
    version: z.literal("1"),
    folders: z.array(importFolderSchema).max(MAX_IMPORT_NODES),
    links: z.array(importLinkSchema).max(MAX_IMPORT_NODES),
    rejected: z.array(importRejectedSchema).max(MAX_IMPORT_NODES),
  })
  .strict()
  .refine(
    (tree) =>
      tree.folders.length + tree.links.length + tree.rejected.length <=
      MAX_IMPORT_NODES,
    { message: "Limite de nós excedido." },
  )
  .refine(
    (tree) => {
      const folderByKey = new Map(tree.folders.map((folder) => [folder.key, folder]));
      return tree.folders.every((folder) => {
        if (folder.key === folder.parentKey) return false;
        if (folder.depth === 0) return folder.parentKey === null;
        if (folder.parentKey === null) return false;
        const parent = folderByKey.get(folder.parentKey);
        return Boolean(parent) && parent!.depth === folder.depth - 1;
      });
    },
    { message: "Hierarquia de pastas inválida." },
  )
  .refine(
    (tree) => {
      const keys = new Set(tree.folders.map((folder) => folder.key));
      return tree.links.every(
        (link) => link.folderKey === null || keys.has(link.folderKey),
      );
    },
    { message: "Link aponta para pasta inexistente." },
  );
export type ImportTree = z.infer<typeof importTreeSchema>;

export const importStatsSchema = z
  .object({
    folders: z.number().int().min(0),
    links: z.number().int().min(0),
    uniqueLinks: z.number().int().min(0),
    duplicates: z.number().int().min(0),
    rejected: z.number().int().min(0),
    flattenedFolders: z.number().int().min(0),
  })
  .strict();
export type ImportStats = z.infer<typeof importStatsSchema>;

export const importDuplicateSchema = z
  .object({
    normalizedUrl: z.string().min(1).max(4096),
    url: z.string().min(1).max(MAX_IMPORT_URL_LENGTH),
    title: z.string().min(1).max(MAX_LINK_TITLE_LENGTH),
    occurrenceCount: z.number().int().min(1),
    duplicateOccurrences: z.number().int().min(1),
    existingItemId: z.string().uuid().nullable(),
    existingItemTitle: z.string().min(1).max(MAX_LINK_TITLE_LENGTH).nullable(),
  })
  .strict();
export type ImportDuplicate = z.infer<typeof importDuplicateSchema>;

export const duplicateDecisionSchema = z
  .object({
    normalizedUrl: z.string().min(1).max(4096),
    decision: z.enum(["skip", "associate"]),
  })
  .strict();
export type DuplicateDecision = z.infer<typeof duplicateDecisionSchema>;

export const confirmImportSchema = z
  .object({
    sessionId: z.string().uuid(),
    duplicateDecisions: z
      .array(duplicateDecisionSchema)
      .max(MAX_DUPLICATE_DECISIONS)
      .default([]),
  })
  .strict();
export type ConfirmImportInput = z.input<typeof confirmImportSchema>;
export type ConfirmImportPayload = z.output<typeof confirmImportSchema>;

export const importResultSchema = z
  .object({
    sessionId: z.string().uuid(),
    imported: z.number().int().min(0),
    skipped: z.number().int().min(0),
    associated: z.number().int().min(0),
    rejected: z.number().int().min(0),
    tagsCreated: z.number().int().min(0),
  })
  .strict();
export type ImportResult = z.infer<typeof importResultSchema>;

export const importPreviewSchema = z
  .object({
    sessionId: z.string().uuid(),
    expiresAt: z.string().min(1),
    tree: importTreeSchema,
    duplicates: z.array(importDuplicateSchema),
    stats: importStatsSchema,
    warnings: z.array(z.string().max(280)),
  })
  .strict();
export type ImportPreview = z.infer<typeof importPreviewSchema>;

export const importFileRequestSchema = z
  .object({
    filename: z.string().min(1).max(255),
    contentType: z.string().min(1).max(128),
  })
  .strict();

export function isAllowedImportFilename(filename: string): boolean {
  return /\.html$/i.test(filename.trim());
}

export function isAllowedImportContentType(contentType: string): boolean {
  return contentType.split(";")[0]?.trim().toLowerCase() === "text/html";
}
