import { describe, expect, it } from "vitest";

import type { SearchTag } from "@/features/search/schemas";

import {
  buildTagHref,
  buildTagTree,
  countTagDescendants,
  flattenTagTree,
  getTagAncestors,
  getTagChildren,
  mergeLibraryParams,
  mergeTagParams,
} from "./tree";

const tags: SearchTag[] = [
  { id: "root", name: "Root", parent_id: null, depth: 0, exact_count: 1, rollup_count: 3 },
  { id: "l1", name: "L1", parent_id: "root", depth: 1, exact_count: 1, rollup_count: 2 },
  { id: "l2", name: "L2", parent_id: "l1", depth: 2, exact_count: 0, rollup_count: 1 },
  { id: "l3", name: "L3", parent_id: "l2", depth: 3, exact_count: 0, rollup_count: 1 },
  { id: "l4", name: "L4", parent_id: "l3", depth: 4, exact_count: 0, rollup_count: 1 },
  { id: "l5", name: "L5", parent_id: "l4", depth: 5, exact_count: 1, rollup_count: 1 },
  { id: "branch", name: "Branch", parent_id: "root", depth: 1, exact_count: 1, rollup_count: 1 },
];

describe("tag tree helpers", () => {
  it("monta árvore profunda e preserva hierarquia na ordem plana", () => {
    const roots = buildTagTree(tags);
    const flat = flattenTagTree(roots);

    expect(roots).toHaveLength(1);
    expect(roots[0]?.name).toBe("Root");
    expect(roots[0]?.children.map((node) => node.name)).toEqual(["Branch", "L1"]);
    expect(flat.map((node) => node.id)).toEqual([
      "root",
      "branch",
      "l1",
      "l2",
      "l3",
      "l4",
      "l5",
    ]);
    expect(flat.find((node) => node.id === "l5")?.depth).toBe(5);
  });

  it("calcula ancestrais, filhos e contagem de descendentes", () => {
    expect(getTagAncestors(tags, "l5").map((tag) => tag.id)).toEqual([
      "root",
      "l1",
      "l2",
      "l3",
      "l4",
      "l5",
    ]);
    expect(getTagChildren(tags, "root").map((tag) => tag.id)).toEqual(["branch", "l1"]);
    expect(countTagDescendants(tags, "root")).toBe(6);
    expect(countTagDescendants(tags, "l5")).toBe(0);
  });

  it("monta href e merge de query preservando contexto de tag", () => {
    expect(buildTagHref("/favoritos", "l3", { q: "react", exact: true })).toBe(
      "/favoritos?q=react&tag=l3&exact=1",
    );
    expect(mergeTagParams("q=react&tag=root&exact=1", { tagId: "l2", exact: false })).toBe(
      "?q=react&tag=l2",
    );
    expect(mergeTagParams("q=react&tag=root&exact=1", { tagId: null })).toBe("?q=react");
  });

  it("mergeLibraryParams reflete filtros e remove defaults vazios", () => {
    expect(
      mergeLibraryParams("q=react&tag=root", {
        kind: "prompt",
        favorite: true,
        archived: true,
        sort: "title",
      }),
    ).toBe("?q=react&tag=root&kind=prompt&favorite=1&archived=1&sort=title");

    expect(
      mergeLibraryParams("q=react&kind=link&favorite=1&archived=1&sort=updated&exact=1&tag=root", {
        q: null,
        kind: null,
        favorite: null,
        archived: null,
        sort: "recent",
        tagId: null,
      }),
    ).toBe("");

    expect(
      mergeLibraryParams("favorite=1&archived=1", {
        favorite: false,
        archived: false,
      }),
    ).toBe("?favorite=0&archived=0");
  });

  it("ignora ciclos e mantém nó órfão acessível", () => {
    const cyclic: SearchTag[] = [
      { id: "a", name: "A", parent_id: "b", depth: 0 },
      { id: "b", name: "B", parent_id: "a", depth: 0 },
      { id: "orphan", name: "Orphan", parent_id: "missing", depth: 1 },
    ];

    const roots = buildTagTree(cyclic);
    expect(roots.map((node) => node.id).sort()).toEqual(["a", "b", "orphan"]);
  });
});
