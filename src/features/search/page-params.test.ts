import { describe, expect, it } from "vitest";

import { parseLibrarySearchParams } from "./page-params";

describe("parseLibrarySearchParams", () => {
  it("mantém query sanitizada, tag UUID válida e exact", () => {
    const tag = "11111111-2222-3333-4444-555555555555";
    expect(
      parseLibrarySearchParams({ q: "  links\tuteis  ", tag, exact: "1" }),
    ).toEqual({ q: "links uteis", tag, exact: true });
  });

  it("descarta tag inválida, exact sem tag, query longa e parâmetros repetidos", () => {
    const parsed = parseLibrarySearchParams({
      q: "a".repeat(200),
      tag: "nao-e-uuid",
      exact: "1",
    });
    expect(parsed.tag).toBeUndefined();
    expect(parsed.exact).toBeUndefined();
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
