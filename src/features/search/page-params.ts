import {
  sanitizeSearchTerm,
  searchKindSchema,
  searchSortSchema,
  type SearchKind,
  type SearchSort,
} from "./schemas";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidTagId(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function readString(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function parseBool(value: string): boolean | undefined {
  if (value === "1" || value === "true") return true;
  if (value === "0" || value === "false") return false;
  return undefined;
}

export type LibrarySearchParams = {
  q?: string;
  tag?: string;
  exact?: boolean;
  kind?: SearchKind;
  favorite?: boolean;
  archived?: boolean;
  sort?: SearchSort;
};

type RawSearchParams = {
  q?: string | string[];
  tag?: string | string[];
  exact?: string | string[];
  kind?: string | string[];
  favorite?: string | string[];
  archived?: string | string[];
  sort?: string | string[];
};

export function parseLibrarySearchParams(
  params: RawSearchParams,
): LibrarySearchParams {
  const query = sanitizeSearchTerm(readString(params.q)).slice(0, 120);
  const rawTag = readString(params.tag);
  const tag = isValidTagId(rawTag) ? rawTag : undefined;
  const exactRaw = parseBool(readString(params.exact));
  const exact = Boolean(tag) && exactRaw === true ? true : undefined;

  const kindParsed = searchKindSchema.safeParse(readString(params.kind));
  const kind = kindParsed.success ? kindParsed.data : undefined;

  const favorite = parseBool(readString(params.favorite));
  const archived = parseBool(readString(params.archived));

  const sortParsed = searchSortSchema.safeParse(readString(params.sort));
  const sort = sortParsed.success ? sortParsed.data : undefined;

  return {
    ...(query ? { q: query } : {}),
    ...(tag ? { tag } : {}),
    ...(exact ? { exact } : {}),
    ...(kind ? { kind } : {}),
    ...(favorite !== undefined ? { favorite } : {}),
    ...(archived !== undefined ? { archived } : {}),
    ...(sort ? { sort } : {}),
  };
}
