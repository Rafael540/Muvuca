import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { confirmImportBatch } from "./confirm-service";
import {
  createImportPreview,
  ImportServiceError,
} from "./preview-service";

const SESSION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function makePreviewClient(existingRows: Array<{
  id: string;
  title: string;
  normalized_url: string;
}>) {
  const inserted: unknown[] = [];
  const rpc = vi.fn(async () => ({
    data: {
      sessionId: SESSION_ID,
      imported: 1,
      skipped: 1,
      associated: 0,
      rejected: 1,
      tagsCreated: 2,
    },
    error: null,
  }));

  const client = {
    rpc,
    from: vi.fn((table: string) => {
      if (table === "items") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => ({
                in: vi.fn(async () => ({ data: existingRows, error: null })),
              })),
            })),
          })),
        };
      }
      if (table === "import_sessions") {
        return {
          insert: vi.fn((value: unknown) => {
            inserted.push(value);
            return {
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: {
                    id: SESSION_ID,
                    expires_at: "2026-12-16T12:15:00.000Z",
                  },
                  error: null,
                })),
              })),
            };
          }),
        };
      }
      throw new Error(`tabela inesperada: ${table}`);
    }),
  };

  return { client: client as unknown as SupabaseClient, inserted, rpc };
}

describe("serviço de prévia de importação", () => {
  it("detecta duplicatas existentes e internas via normalizedUrl", async () => {
    const { client, inserted } = makePreviewClient([
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        title: "Existente",
        normalized_url: "https://existing.example/",
      },
    ]);
    const html = `<DL><p>
      <DT><A HREF="https://Existing.example/">Existente</A>
      <DT><A HREF="https://new.example/Page/?utm_source=x">Novo</A>
      <DT><A HREF="https://new.example/Page">Novo repetido</A>
      <DT><A HREF="javascript:alert(1)">Inseguro</A>
    </DL>`;

    const preview = await createImportPreview(client, "user-a", html);

    expect(preview.sessionId).toBe(SESSION_ID);
    expect(preview.stats).toEqual({
      folders: 0,
      links: 3,
      uniqueLinks: 1,
      duplicates: 2,
      rejected: 1,
      flattenedFolders: 0,
    });
    expect(preview.duplicates).toHaveLength(2);
    expect(preview.duplicates[0]).toMatchObject({
      normalizedUrl: "https://existing.example/",
      occurrenceCount: 1,
      duplicateOccurrences: 1,
      existingItemId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    });
    expect(preview.duplicates[1]).toMatchObject({
      normalizedUrl: "https://new.example/Page",
      occurrenceCount: 2,
      duplicateOccurrences: 1,
      existingItemId: null,
    });

    expect(inserted).toHaveLength(1);
    const row = inserted[0] as {
      owner_id: string;
      status: string;
      parsed_tree: { links: unknown[]; rejected: unknown[] };
      stats: { duplicates: number };
    };
    expect(row.owner_id).toBe("user-a");
    expect(row.status).toBe("pending");
    expect(row.parsed_tree.links).toHaveLength(3);
    expect(row.parsed_tree.rejected).toHaveLength(1);
    expect(row.stats.duplicates).toBe(2);
  });

  it("propaga erros de parser sem vazar conteúdo", async () => {
    const { client } = makePreviewClient([]);
    await expect(
      createImportPreview(client, "user-a", "x".repeat(5 * 1024 * 1024 + 1)),
    ).rejects.toMatchObject({ code: "file_too_large" });
    await expect(
      createImportPreview(client, "user-a", "   "),
    ).rejects.toBeInstanceOf(ImportServiceError);
  });
});

describe("serviço de confirmação", () => {
  it("chama RPC transacional com decisões e valida retorno", async () => {
    const { client, rpc } = makePreviewClient([]);
    const result = await confirmImportBatch(client, {
      sessionId: SESSION_ID,
      duplicateDecisions: [
        { normalizedUrl: "https://example.com/", decision: "skip" },
      ],
    });

    expect(rpc).toHaveBeenCalledWith("import_bookmarks_batch", {
      p_session_id: SESSION_ID,
      p_duplicate_decisions: [
        { normalizedUrl: "https://example.com/", decision: "skip" },
      ],
    });
    expect(result).toEqual({
      sessionId: SESSION_ID,
      imported: 1,
      skipped: 1,
      associated: 0,
      rejected: 1,
      tagsCreated: 2,
    });
  });

  it("mapeia sessão expirada e payload inválido para erros seguros", async () => {
    const { client } = makePreviewClient([]);
    vi.mocked(client.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "import_session_invalid" },
    } as never);

    await expect(
      confirmImportBatch(client, { sessionId: SESSION_ID }),
    ).rejects.toMatchObject({ code: "session_invalid" });

    await expect(
      confirmImportBatch(client, { sessionId: "inválido" }),
    ).rejects.toMatchObject({ code: "invalid_payload" });
  });
});
