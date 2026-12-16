import { describe, expect, it } from "vitest";

import {
  MAX_SEARCH_QUERY_LENGTH,
  parseSearchFilters,
  sanitizeSearchTerm,
  searchFiltersSchema,
} from "./schemas";

const TAG_ID = "11111111-1111-4111-8111-111111111111";

describe("sanitizeSearchTerm", () => {
  it("remove caracteres de controle, colapsa espaços e preserva acentos", () => {
    expect(sanitizeSearchTerm("  Café\u0000 \t com\nPão  ")).toBe(
      "Café com Pão",
    );
  });

  it("mantém caracteres especiais de busca sem interpretar SQL", () => {
    expect(sanitizeSearchTerm("100%_' OR 1=1 --")).toBe("100%_' OR 1=1 --");
  });
});

describe("searchFiltersSchema", () => {
  it("aplica padrões seguros", () => {
    expect(searchFiltersSchema.parse({ q: "  café  " })).toEqual({
      q: "café",
      archived: false,
      tagExact: false,
      sort: "recent",
      limit: 20,
    });
  });

  it("aceita filtros combinados válidos", () => {
    const parsed = searchFiltersSchema.parse({
      q: "design",
      kind: "link",
      favorite: true,
      archived: true,
      tagId: TAG_ID,
      tagExact: true,
      sort: "title",
      limit: 50,
    });
    expect(parsed.kind).toBe("link");
    expect(parsed.favorite).toBe(true);
    expect(parsed.archived).toBe(true);
    expect(parsed.tagId).toBe(TAG_ID);
    expect(parsed.sort).toBe("title");
  });

  it("rejeita termos acima do limite máximo", () => {
    expect(
      searchFiltersSchema.safeParse({ q: "a".repeat(MAX_SEARCH_QUERY_LENGTH) })
        .success,
    ).toBe(true);
    expect(
      searchFiltersSchema.safeParse({
        q: "a".repeat(MAX_SEARCH_QUERY_LENGTH + 1),
      }).success,
    ).toBe(false);
    expect(
      searchFiltersSchema.safeParse({ q: "a".repeat(1000) }).success,
    ).toBe(false);
  });

  it("aplica whitelist estrita na ordenação e rejeita campos desconhecidos", () => {
    for (const sort of ["recent", "updated", "title"]) {
      expect(searchFiltersSchema.safeParse({ sort }).success).toBe(true);
    }
    expect(
      searchFiltersSchema.safeParse({ sort: "created_at desc; drop table" })
        .success,
    ).toBe(false);
    expect(
      searchFiltersSchema.safeParse({
        sort: "recent",
        owner_id: "outro-usuario",
      }).success,
    ).toBe(false);
  });

  it("valida tag, limite e tipo", () => {
    expect(searchFiltersSchema.safeParse({ tagId: "not-a-uuid" }).success).toBe(
      false,
    );
    expect(searchFiltersSchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(searchFiltersSchema.safeParse({ limit: 51 }).success).toBe(false);
    expect(searchFiltersSchema.safeParse({ kind: "page" }).success).toBe(false);
  });
});

describe("parseSearchFilters", () => {
  it("interpreta parâmetros de URL complejos", () => {
    const params = new URLSearchParams({
      q: " Café ",
      kind: "prompt",
      favorite: "true",
      archived: "1",
      tagId: TAG_ID,
      tagExact: "false",
      sort: "updated",
      limit: "10",
      unrelated: "ignorado",
    });

    expect(parseSearchFilters(params)).toEqual({
      q: "Café",
      kind: "prompt",
      favorite: true,
      archived: true,
      tagId: TAG_ID,
      tagExact: false,
      sort: "updated",
      limit: 10,
    });
  });

  it("rejeita parâmetros inválidos", () => {
    expect(() =>
      parseSearchFilters(new URLSearchParams({ sort: "asc" })),
    ).toThrow();
    expect(() =>
      parseSearchFilters(new URLSearchParams({ favorite: "talvez" })),
    ).toThrow();
    expect(() =>
      parseSearchFilters(new URLSearchParams({ limit: "999" })),
    ).toThrow();
    expect(() =>
      parseSearchFilters(new URLSearchParams({ q: "x".repeat(121) })),
    ).toThrow();
  });
});
