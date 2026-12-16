import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import {
  buildSearchRpcArgs,
  decodeCursor,
  encodeCursor,
  runSearchQuery,
  type CursorPayload,
} from "./query";
import { searchFiltersSchema } from "./schemas";

const ID = "11111111-1111-4111-8111-111111111111";

describe("cursor de paginação", () => {
  const cases: CursorPayload[] = [
    {
      v: 1,
      sort: "recent",
      createdAt: "2026-12-16T12:00:00.000+00:00",
      id: ID,
    },
    {
      v: 1,
      sort: "updated",
      updatedAt: "2026-12-16T13:00:00.000+00:00",
      id: ID,
    },
    { v: 1, sort: "title", title: "Café com Pão", id: ID },
  ];

  it("faz roundtrip para todas as ordenações", () => {
    for (const payload of cases) {
      const token = encodeCursor(payload);
      expect(decodeCursor(token, payload.sort)).toEqual(payload);
    }
  });

  it("rejeita cursor adulterado, inválido ou de ordenação diferente", () => {
    const token = encodeCursor(cases[0]!);
    expect(decodeCursor("não-é-base64-json")).toBeNull();
    expect(
      decodeCursor(
        Buffer.from(JSON.stringify({ v: 1, sort: "recent" })).toString(
          "base64url",
        ),
      ),
    ).toBeNull();
    expect(decodeCursor(token, "title")).toBeNull();
  });
});

describe("buildSearchRpcArgs", () => {
  it("mapeia filtros combinados para parâmetros vinculados", () => {
    const filters = searchFiltersSchema.parse({
      q: " café ",
      kind: "link",
      favorite: true,
      archived: false,
      tagId: ID,
      tagExact: true,
      sort: "updated",
      limit: 20,
    });

    expect(buildSearchRpcArgs(filters, null)).toEqual({
      p_query: "café",
      p_kind: "link",
      p_favorite: true,
      p_archived: false,
      p_tag_id: ID,
      p_tag_exact: true,
      p_sort: "updated",
      p_limit: 21,
      p_cursor_created_at: null,
      p_cursor_updated_at: null,
      p_cursor_title: null,
      p_cursor_id: null,
    });
  });

  it("envia cursor somente para a ordenação correspondente", () => {
    const filters = searchFiltersSchema.parse({ sort: "title" });
    const args = buildSearchRpcArgs(filters, {
      v: 1,
      sort: "title",
      title: "Alfa",
      id: ID,
    });

    expect(args.p_query).toBeNull();
    expect(args.p_cursor_title).toBe("Alfa");
    expect(args.p_cursor_id).toBe(ID);
    expect(args.p_cursor_created_at).toBeNull();
    expect(args.p_cursor_updated_at).toBeNull();
  });

  it("rejeita cursor de ordenação divergente", () => {
    const filters = searchFiltersSchema.parse({ sort: "recent" });
    expect(() =>
      buildSearchRpcArgs(filters, {
        v: 1,
        sort: "title",
        title: "Alfa",
        id: ID,
      }),
    ).toThrow("cursor_sort_mismatch");
  });
});

function fakeSupabase(rows: unknown[]): SupabaseClient {
  return {
    rpc: async () => ({ data: rows, error: null }),
  } as unknown as SupabaseClient;
}

describe("runSearchQuery", () => {
  const baseRow = {
    id: ID,
    kind: "link" as const,
    title: "Café",
    description: null,
    url: "https://example.com",
    domain: "example.com",
    favorite: false,
    archived_at: null,
    created_at: "2026-12-16T12:00:00.000+00:00",
    updated_at: "2026-12-16T12:00:00.000+00:00",
    prompt_preview: "",
    tags: [],
  };

  it("aceita a linha placeholder de página vazia e preserva a contagem", async () => {
    const filters = searchFiltersSchema.parse({});
    const placeholder = {
      ...baseRow,
      id: null,
      kind: null,
      title: null,
      favorite: null,
      created_at: null,
      updated_at: null,
      total_count: 0,
    };

    const result = await runSearchQuery(
      fakeSupabase([placeholder]),
      filters,
      null,
    );
    expect(result).toEqual({ items: [], total: 0, nextCursor: null });
  });

  it("limita a página e gera cursor com o último item exibido", async () => {
    const filters = searchFiltersSchema.parse({ sort: "title", limit: 1 });
    const secondId = "22222222-2222-4222-8222-222222222222";
    const rows = [
      { ...baseRow, title: "Alfa", total_count: 2 },
      { ...baseRow, id: secondId, title: "Beta", total_count: 2 },
    ];

    const result = await runSearchQuery(fakeSupabase(rows), filters, null);
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(2);
    expect(result.nextCursor).not.toBeNull();
    expect(decodeCursor(result.nextCursor!, "title")).toEqual({
      v: 1,
      sort: "title",
      title: "Alfa",
      id: ID,
    });
  });
});
