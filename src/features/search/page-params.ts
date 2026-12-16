import { sanitizeSearchTerm } from "./schemas";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LibrarySearchParams = {
  q?: string;
  tag?: string;
};

type RawSearchParams = {
  q?: string | string[];
  tag?: string | string[];
};

export function parseLibrarySearchParams(
  params: RawSearchParams,
): LibrarySearchParams {
  const rawQuery = typeof params.q === "string" ? params.q : "";
  const query = sanitizeSearchTerm(rawQuery).slice(0, 120);
  const rawTag = typeof params.tag === "string" ? params.tag : "";
  const tag = UUID_PATTERN.test(rawTag) ? rawTag : undefined;

  return {
    ...(query ? { q: query } : {}),
    ...(tag ? { tag } : {}),
  };
}
