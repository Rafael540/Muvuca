import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createItemAction,
  deleteItemAction,
  getItemAction,
  updateItemAction,
} from "./actions";

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  getUserOrNull: vi.fn(),
  createServerSupabaseClient: vi.fn(),
  logEvent: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/security/auth-guard", () => ({ getUserOrNull: mocks.getUserOrNull }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: mocks.createServerSupabaseClient }));
vi.mock("@/lib/observability/logger", () => ({ logEvent: mocks.logEvent }));

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const TAG_A1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const TAG_A2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const TAG_B1 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1";

type ItemRow = {
  id: string;
  owner_id: string;
  kind: "link" | "prompt";
  title: string;
  description: string | null;
  url: string | null;
  domain: string | null;
  normalized_url: string | null;
  prompt_content: string | null;
  favorite: boolean;
  archived_at: string | null;
};

type ItemTagRow = { item_id: string; tag_id: string; owner_id: string };

let items: Map<string, ItemRow>;
let itemTags: ItemTagRow[];
let currentUser: string | null;
let nextId: number;

function normalizeUrl(url: string | null) {
  return url ? url.toLowerCase().replace(/\/+$/, "") : null;
}

function tagsFor(itemId: string) {
  return itemTags.filter((row) => row.item_id === itemId).map((row) => ({ tag_id: row.tag_id }));
}

function uniqueTagIds(tagIds: string[]) {
  return Array.from(new Set(tagIds));
}

function ownedTags(tagIds: string[]) {
  return uniqueTagIds(tagIds).every((id) =>
    [TAG_A1, TAG_A2].includes(id) && currentUser === USER_A
      ? true
      : [TAG_B1].includes(id) && currentUser === USER_B,
  );
}

function makeClient() {
  const rpc = vi.fn(async (name: string, params: Record<string, unknown>) => {
    if (!currentUser) return { data: null, error: { code: "42501", message: "authentication_required" } };
    const tagIds = (params.p_tag_ids as string[] | undefined) ?? [];

    if (name === "create_item_with_tags") {
      if (!ownedTags(tagIds)) return { data: null, error: { code: "42501", message: "parent_forbidden" } };
      const url = (params.p_url as string | null) ?? null;
      const normalized = normalizeUrl(url);
      if (normalized && Array.from(items.values()).some(
        (row) => row.owner_id === currentUser && row.normalized_url === normalized,
      )) {
        return { data: null, error: { code: "23505", message: "items_owner_normalized_url_key" } };
      }
      const id = `00000000-0000-4000-8000-${String(nextId++).padStart(12, "0")}`;
      const row: ItemRow = {
        id,
        owner_id: currentUser,
        kind: params.p_kind as "link" | "prompt",
        title: params.p_title as string,
        description: (params.p_description as string | null) ?? null,
        url,
        domain: url ? new URL(url).hostname : null,
        normalized_url: normalized,
        prompt_content: (params.p_prompt_content as string | null) ?? null,
        favorite: false,
        archived_at: null,
      };
      items.set(id, row);
      for (const tag_id of uniqueTagIds(tagIds)) {
        itemTags.push({ item_id: id, tag_id, owner_id: currentUser });
      }
      return { data: id, error: null };
    }

    if (name === "update_item_with_tags") {
      const id = params.p_id as string;
      const row = items.get(id);
      if (!row || row.owner_id !== currentUser) {
        return { data: null, error: { code: "P0002", message: "item_not_found" } };
      }
      if (!ownedTags(tagIds)) return { data: null, error: { code: "42501", message: "parent_forbidden" } };
      const url = (params.p_url as string | null) ?? null;
      const normalized = normalizeUrl(url);
      if (normalized && Array.from(items.values()).some(
        (other) => other.id !== id && other.owner_id === currentUser && other.normalized_url === normalized,
      )) {
        return { data: null, error: { code: "23505", message: "items_owner_normalized_url_key" } };
      }
      items.set(id, {
        ...row,
        kind: params.p_kind as "link" | "prompt",
        title: params.p_title as string,
        description: (params.p_description as string | null) ?? null,
        url,
        domain: url ? new URL(url).hostname : null,
        normalized_url: normalized,
        prompt_content: (params.p_prompt_content as string | null) ?? null,
      });
      itemTags = itemTags.filter((link) => link.item_id !== id);
      for (const tag_id of uniqueTagIds(tagIds)) {
        itemTags.push({ item_id: id, tag_id, owner_id: currentUser });
      }
      return { data: id, error: null };
    }

    throw new Error(`Unexpected RPC: ${name}`);
  });

  const from = vi.fn((table: string) => {
    if (table !== "items") throw new Error(`Unexpected table: ${table}`);
    return {
      delete: () => ({
        eq: async (_col: string, id: string) => {
          const row = items.get(id);
          if (!currentUser || !row || row.owner_id !== currentUser) {
            return { error: null, count: 0 };
          }
          items.delete(id);
          itemTags = itemTags.filter((link) => link.item_id !== id);
          return { error: null, count: 1 };
        },
      }),
      select: () => ({
        eq: (col: string, id: string) => ({
          maybeSingle: async () => {
            if (col !== "id") throw new Error(`Unexpected column: ${col}`);
            const row = items.get(id);
            if (!currentUser || !row || row.owner_id !== currentUser) return { data: null, error: null };
            return { data: { ...row, item_tags: tagsFor(id) }, error: null };
          },
        }),
      }),
      update: (patch: Partial<ItemRow>) => ({
        eq: (col: string, id: string) => ({
          select: () => ({
            maybeSingle: async () => {
              const row = items.get(id);
              if (!currentUser || !row || row.owner_id !== currentUser) return { data: null, error: null };
              items.set(id, { ...row, ...patch });
              return { data: { id }, error: null };
            },
          }),
        }),
      }),
    };
  });

  return { rpc, from } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  items = new Map();
  itemTags = [];
  nextId = 1;
  currentUser = USER_A;
  mocks.getUserOrNull.mockImplementation(async () =>
    currentUser ? { id: currentUser } : null,
  );
  mocks.createServerSupabaseClient.mockImplementation(async () => makeClient());
});

describe("items CRUD + associações de tags", () => {
  it("executa fluxo completo: criar, visualizar, editar, trocar tags e excluir", async () => {
    const created = await createItemAction({
      kind: "link",
      title: " Referência ",
      description: " ",
      url: "https://example.com/a",
      tagIds: [TAG_A1, TAG_A2, TAG_A1],
    });
    expect(created).toMatchObject({ status: "success" });
    const id = (created as { id: string }).id;

    const detail = await getItemAction({ id });
    expect(detail.status).toBe("success");
    if (detail.status !== "success") return;
    expect(detail.item).toMatchObject({
      id,
      kind: "link",
      title: "Referência",
      description: null,
      url: "https://example.com/a",
      tag_ids: [TAG_A1, TAG_A2],
    });

    const updated = await updateItemAction({
      id,
      kind: "link",
      title: "Referência atualizada",
      description: "Nova descrição",
      url: "https://example.com/b",
      tagIds: [TAG_A2],
    });
    expect(updated).toMatchObject({ status: "success", id });

    const afterUpdate = await getItemAction({ id });
    expect(afterUpdate.status).toBe("success");
    if (afterUpdate.status !== "success") return;
    expect(afterUpdate.item.title).toBe("Referência atualizada");
    expect(afterUpdate.item.tag_ids).toEqual([TAG_A2]);

    const removedTags = await updateItemAction({
      id,
      kind: "link",
      title: "Sem tags",
      description: null,
      url: "https://example.com/b",
      tagIds: [],
    });
    expect(removedTags.status).toBe("success");

    const afterRemoval = await getItemAction({ id });
    expect(afterRemoval.status).toBe("success");
    if (afterRemoval.status !== "success") return;
    expect(afterRemoval.item.tag_ids).toEqual([]);

    expect(await deleteItemAction({ id })).toEqual({ status: "success" });
    await expect(getItemAction({ id })).resolves.toMatchObject({ status: "error" });
    expect(itemTags).toEqual([]);
    expect(mocks.revalidatePath).toHaveBeenCalled();
  });

  it("cria e edita prompt com conteúdo e associações de tags", async () => {
    const created = await createItemAction({
      kind: "prompt",
      title: "Resumo",
      promptContent: "  Resuma o texto  ",
      tagIds: [TAG_A1],
    });
    expect(created.status).toBe("success");
    const id = (created as { id: string }).id;

    const detail = await getItemAction({ id });
    expect(detail.status).toBe("success");
    if (detail.status !== "success") return;
    expect(detail.item.prompt_content).toBe("Resuma o texto");
    expect(detail.item.tag_ids).toEqual([TAG_A1]);

    const updated = await updateItemAction({
      id,
      kind: "prompt",
      title: "Resumo longo",
      promptContent: "Resuma em três tópicos",
      tagIds: [TAG_A2],
    });
    expect(updated.status).toBe("success");
    const afterUpdate = await getItemAction({ id });
    expect(afterUpdate.status).toBe("success");
    if (afterUpdate.status !== "success") return;
    expect(afterUpdate.item.tag_ids).toEqual([TAG_A2]);
  });

  it("valida server-side antes de tocar no banco", async () => {
    const invalid = await createItemAction({
      kind: "link",
      title: "  ",
      url: "javascript:alert(1)",
    });
    expect(invalid).toMatchObject({ status: "error", code: "invalid_input" });
    expect(mocks.createServerSupabaseClient).not.toHaveBeenCalled();

    const invalidUpdate = await updateItemAction({
      id: "not-a-uuid",
      kind: "prompt",
      title: "T",
      promptContent: "x",
    });
    expect(invalidUpdate).toMatchObject({ status: "error", code: "invalid_input" });
  });

  it("bloqueia acesso sem sessão em todas as operações", async () => {
    currentUser = null;

    expect(await createItemAction({ kind: "link", title: "T", url: "https://a.com" }))
      .toMatchObject({ status: "error", code: "unauthorized" });
    expect(await updateItemAction({
      id: "00000000-0000-4000-8000-000000000001",
      kind: "link", title: "T", url: "https://a.com",
    })).toMatchObject({ status: "error", code: "unauthorized" });
    expect(await deleteItemAction({ id: "00000000-0000-4000-8000-000000000001" }))
      .toMatchObject({ status: "error", code: "unauthorized" });
    expect(await getItemAction({ id: "00000000-0000-4000-8000-000000000001" }))
      .toMatchObject({ status: "error" });
  });

  it("mapeia erros de URL duplicada, tag de outro usuário e item inexistente", async () => {
    const first = await createItemAction({ kind: "link", title: "A", url: "https://example.com/" });
    expect(first.status).toBe("success");

    expect(await createItemAction({ kind: "link", title: "B", url: "https://EXAMPLE.com" }))
      .toMatchObject({ status: "error", code: "duplicate_url" });

    expect(await createItemAction({
      kind: "link", title: "C", url: "https://example.com/c", tagIds: [TAG_B1],
    })).toMatchObject({ status: "error", code: "unauthorized" });
    expect(Array.from(items.values())).toHaveLength(1);

    expect(await updateItemAction({
      id: "99999999-9999-4999-8999-999999999999",
      kind: "prompt", title: "X", promptContent: "conteúdo",
    })).toMatchObject({ status: "error", code: "not_found" });
  });
});
