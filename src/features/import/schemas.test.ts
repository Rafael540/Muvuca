import { describe, expect, it } from "vitest";

import {
  confirmImportSchema,
  importTreeSchema,
  isAllowedImportContentType,
  isAllowedImportFilename,
  MAX_IMPORT_NODES,
} from "./schemas";

describe("schemas de importação", () => {
  it("valida confirmação com decisões padrão e estritas", () => {
    const parsed = confirmImportSchema.parse({
      sessionId: "11111111-1111-4111-8111-111111111111",
    });
    expect(parsed.duplicateDecisions).toEqual([]);

    expect(
      confirmImportSchema.safeParse({
        sessionId: "11111111-1111-4111-8111-111111111111",
        duplicateDecisions: [
          { normalizedUrl: "https://example.com/", decision: "associate" },
        ],
      }).success,
    ).toBe(true);

    expect(
      confirmImportSchema.safeParse({
        sessionId: "11111111-1111-4111-8111-111111111111",
        duplicateDecisions: [
          { normalizedUrl: "https://example.com/", decision: "delete" },
        ],
      }).success,
    ).toBe(false);

    expect(
      confirmImportSchema.safeParse({
        sessionId: "não-uuid",
      }).success,
    ).toBe(false);

    expect(
      confirmImportSchema.safeParse({
        sessionId: "11111111-1111-4111-8111-111111111111",
        extra: true,
      }).success,
    ).toBe(false);
  });

  it("valida árvore, profundidade e limites", () => {
    const validTree = {
      version: "1",
      folders: [
        { key: "f1", name: "Raiz", parentKey: null, depth: 0 },
        { key: "f2", name: "Filha", parentKey: "f1", depth: 1 },
      ],
      links: [
        {
          title: "Link",
          url: "https://example.com/",
          folderKey: "f2",
          normalizedUrl: "https://example.com/",
          domain: "example.com",
        },
      ],
      rejected: [{ reason: "unsafe_url" }],
    };
    expect(importTreeSchema.safeParse(validTree).success).toBe(true);

    expect(
      importTreeSchema.safeParse({
        ...validTree,
        folders: [
          { key: "f1", name: "Raiz", parentKey: null, depth: 0 },
          { key: "f2", name: "Profunda", parentKey: "f1", depth: 6 },
        ],
      }).success,
    ).toBe(false);

    expect(
      importTreeSchema.safeParse({
        ...validTree,
        links: [{ ...validTree.links[0], folderKey: "inexistente" }],
      }).success,
    ).toBe(false);

    expect(
      importTreeSchema.safeParse({
        ...validTree,
        folders: Array.from({ length: MAX_IMPORT_NODES + 1 }, (_, index) => ({
          key: `f${index}`,
          name: "P",
          parentKey: null,
          depth: 0,
        })),
      }).success,
    ).toBe(false);
  });

  it("aceita apenas .html e text/html", () => {
    expect(isAllowedImportFilename("favoritos.html")).toBe(true);
    expect(isAllowedImportFilename("Favoritos.HTML")).toBe(true);
    expect(isAllowedImportFilename("favoritos.htm")).toBe(false);
    expect(isAllowedImportFilename("favoritos.txt")).toBe(false);
    expect(isAllowedImportFilename("favoritos.html.exe")).toBe(false);
    expect(isAllowedImportContentType("text/html")).toBe(true);
    expect(isAllowedImportContentType("text/html; charset=utf-8")).toBe(true);
    expect(isAllowedImportContentType("application/json")).toBe(false);
    expect(isAllowedImportContentType("text/htmlx")).toBe(false);
  });
});
