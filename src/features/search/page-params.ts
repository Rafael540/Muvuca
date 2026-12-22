import { sanitizeSearchTerm } from "./schemas";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidTagId(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export type LibrarySearchParams = {
  q?: string;
  tag?: string;
  exact?: boolean;
};

type RawSearchParams = {
  q?: string | string[];
  tag?: string | string[];
  exact?: string | string[];
};

export function parseLibrarySearchParams(
  params: RawSearchParams,
): LibrarySearchParams {
  const rawQuery = typeof params.q === "string" ? params.q : "";
  const query = sanitizeSearchTerm(rawQuery).slice(0, 120);
  const rawTag = typeof params.tag === "string" ? params.tag : "";
  const tag = isValidTagId(rawTag) ? rawTag : undefined;
  const rawExact = typeof params.exact === "string" ? params.exact : "";
  const exact =
    Boolean(tag) && (rawExact === "1" || rawExact === "true") ? true : undefined;

  return {
    ...(query ? { q: query } : {}),
    ...(tag ? { tag } : {}),
    ...(exact ? { exact } : {}),
  };
}
