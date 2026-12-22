import { describe, expect, it } from "vitest";

import { parseLibrarySearchParams } from "./page-params";

describe("parseLibrarySearchParams", () => {
  it("mantém query sanitizada, tag UUID válida e filtros", () => {
    const tag = "11111111-2222-3333-4444-555555555555";
    expect(
      parseLibrarySearchParams({
        q: "  links\tuteis  ",
        tag,
        exact: "1",
        kind: "link",
        favorite: "1",
        archived: "false",
        sort: "title",
      }),
    ).toEqual({
      q: "links uteis",
      tag,
      exact: true,
      kind: "link",
      favorite: true,
      archived: false,
      sort: "title",
    });
  });

  it("descarta valores inválidos, exact sem tag e parâmetros repetidos", () => {
    const parsed = parseLibrarySearchParams({
      q: "a".repeat(200),
      tag: "nao-e-uuid",
      exact: "1",
      kind: "video",
      favorite: "talvez",
      sort: "random",
    });
    expect(parsed.tag).toBeUndefined();
    expect(parsed.exact).toBeUndefined();
    expect(parsed.kind).toBeUndefined();
    expect(parsed.favorite).toBeUndefined();
    expect(parsed.sort).toBeUndefined();
    expect(parsed.q).toHaveLength(120);

    expect(parseLibrarySearchParams({ q: ["um", "dois"] })).toEqual({});
    expect(parseLibrarySearchParams({ tag: "../../etc" })).toEqual({});
    expect(
      parseLibrarySearchParams({
        tag: "11111111-2222-3333-4444-555555555555",
        exact: "0",
      }),
    ).toEqual({ tag: "11111111-2222-3333-4444-555555555555" });
  });
});
