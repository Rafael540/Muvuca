import { describe, expect, it } from "vitest";

import { parseLibrarySearchParams } from "./page-params";

describe("parseLibrarySearchParams", () => {
  it("mantém query sanitizada e tag UUID válida", () => {
    const tag = "11111111-2222-3333-4444-555555555555";
    expect(
      parseLibrarySearchParams({ q: "  links\tuteis  ", tag }),
    ).toEqual({ q: "links uteis", tag });
  });

  it("descarta tag inválida, query longa e parâmetros repetidos", () => {
    const parsed = parseLibrarySearchParams({
      q: "a".repeat(200),
      tag: "nao-e-uuid",
    });
    expect(parsed.tag).toBeUndefined();
    expect(parsed.q).toHaveLength(120);

    expect(parseLibrarySearchParams({ q: ["um", "dois"] })).toEqual({});
    expect(parseLibrarySearchParams({ tag: "../../etc" })).toEqual({});
  });
});
