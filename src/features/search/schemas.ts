import { z } from "zod";

export const MAX_SEARCH_QUERY_LENGTH = 120;
export const SEARCH_PAGE_SIZE_DEFAULT = 20;
export const SEARCH_PAGE_SIZE_MAX = 50;
export const SEARCH_DEBOUNCE_MS = 200;

export const searchSortSchema = z.enum(["recent", "updated", "title"]);
export const searchKindSchema = z.enum(["link", "prompt"]);

export type SearchSort = z.infer<typeof searchSortSchema>;
export type SearchKind = z.infer<typeof searchKindSchema>;

export type SearchTag = {
  id: string;
  name: string;
  color?: string;
  description?: string | null;
  parent_id?: string | null;
  depth?: number;
  /** Itens ativos associados diretamente à tag. */
  exact_count?: number;
  /** Itens ativos da tag e de toda a descendência, deduplicados. */
  rollup_count?: number;
};

export type SearchItem = {
  id: string;
  kind: SearchKind;
  title: string;
  description: string | null;
  url: string | null;
  domain: string | null;
  favorite: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  prompt_preview: string;
  tags: SearchTag[];
};

const MAX_RAW_QUERY_LENGTH = 240;

export function sanitizeSearchTerm(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const searchQuerySchema = z
  .string()
  .max(MAX_RAW_QUERY_LENGTH)
  .transform(sanitizeSearchTerm)
  .pipe(z.string().max(MAX_SEARCH_QUERY_LENGTH));

export const searchFiltersSchema = z
  .object({
    q: searchQuerySchema.optional().default(""),
    kind: searchKindSchema.optional(),
    favorite: z.boolean().optional(),
    archived: z.boolean().optional().default(false),
    tagId: z.string().uuid().optional(),
    tagExact: z.boolean().optional().default(false),
    sort: searchSortSchema.optional().default("recent"),
    cursor: z.string().max(1024).optional(),
    limit: z
      .number()
      .int()
      .min(1)
      .max(SEARCH_PAGE_SIZE_MAX)
      .optional()
      .default(SEARCH_PAGE_SIZE_DEFAULT),
  })
  .strict();

export type SearchFilters = z.infer<typeof searchFiltersSchema>;
export type SearchFiltersInput = z.input<typeof searchFiltersSchema>;

type ParamSource =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

const KNOWN_PARAM_KEYS = [
  "q",
  "kind",
  "favorite",
  "archived",
  "tagId",
  "tagExact",
  "sort",
  "cursor",
  "limit",
] as const;

function readParam(source: ParamSource, key: string): string | undefined {
  if (source instanceof URLSearchParams) {
    const value = source.get(key);
    return value === null ? undefined : value;
  }

  const value = source[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseOptionalBoolean(value: string | undefined): unknown {
  if (value === undefined) return undefined;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return value;
}

function parseOptionalInteger(value: string | undefined): unknown {
  if (value === undefined) return undefined;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}

function readRawParams(source: ParamSource): Record<string, unknown> {
  const raw: Record<string, unknown> = {};

  for (const key of KNOWN_PARAM_KEYS) {
    const value = readParam(source, key);
    if (value === undefined || value === "") continue;

    if (key === "favorite" || key === "archived" || key === "tagExact") {
      raw[key] = parseOptionalBoolean(value);
    } else if (key === "limit") {
      raw[key] = parseOptionalInteger(value);
    } else {
      raw[key] = value;
    }
  }

  return raw;
}

export function parseSearchFilters(source: ParamSource): SearchFilters {
  return searchFiltersSchema.parse(readRawParams(source));
}
