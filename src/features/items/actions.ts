"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logEvent } from "@/lib/observability/logger";
import { getUserOrNull } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import {
  createItemSchema,
  itemIdSchema,
  normalizeOptionalText,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemInput,
} from "./schemas";

export type ItemActionResult =
  | { status: "success"; id?: string }
  | {
      status: "error";
      code:
        | "invalid_input"
        | "unauthorized"
        | "not_found"
        | "duplicate_url"
        | "save_failed";
      message: string;
    };

function revalidateLibrary() {
  revalidatePath("/");
  revalidatePath("/favoritos");
  revalidatePath("/arquivo");
}

function mapWriteError(error: { code?: string; message?: string }): ItemActionResult {
  const code = error.code ?? "";
  const message = error.message ?? "";
  if (code === "23505" || message.includes("items_owner_normalized_url_key")) {
    return {
      status: "error",
      code: "duplicate_url",
      message: "Esse link já existe na sua biblioteca.",
    };
  }
  return {
    status: "error",
    code: "save_failed",
    message: "Não foi possível salvar agora. Tente novamente.",
  };
}

async function syncItemTags(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  itemId: string,
  tagIds: string[],
) {
  const { error: delError } = await supabase
    .from("item_tags")
    .delete()
    .eq("item_id", itemId);
  if (delError) throw delError;

  const unique = Array.from(new Set(tagIds));
  if (unique.length === 0) return;

  const rows = unique.map((tagId) => ({ item_id: itemId, tag_id: tagId }));
  const { error: insError } = await supabase.from("item_tags").insert(rows);
  if (insError) throw insError;
}

export async function createItemAction(
  input: CreateItemInput,
): Promise<ItemActionResult> {
  const parsed = createItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      code: "invalid_input",
      message: "Revise os campos e tente novamente.",
    };
  }

  const user = await getUserOrNull();
  if (!user) {
    return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };
  }

  const data = parsed.data;
  const payload =
    data.kind === "link"
      ? {
          kind: "link" as const,
          title: data.title,
          description: normalizeOptionalText(data.description),
          url: data.url,
          prompt_content: null,
        }
      : {
          kind: "prompt" as const,
          title: data.title,
          description: normalizeOptionalText(data.description),
          prompt_content: data.promptContent,
          url: null,
        };

  try {
    const supabase = await createServerSupabaseClient();
    const { data: row, error } = await supabase
      .from("items")
      .insert(payload as never)
      .select("id")
      .single();

    if (error || !row) {
      logEvent({ action: "items.create", outcome: "error", errorCode: error?.code ?? "insert_failed" });
      return mapWriteError({ code: error?.code, message: error?.message });
    }

    await syncItemTags(supabase, row.id, data.tagIds ?? []);

    logEvent({ action: "items.create", outcome: "success" });
    revalidateLibrary();
    return { status: "success", id: row.id };
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String((error as { code?: string }).code) : "unknown";
    logEvent({ action: "items.create", outcome: "error", errorCode: code });
    return mapWriteError(typeof error === "object" && error ? (error as { code?: string; message?: string }) : {});
  }
}

export async function updateItemAction(
  input: UpdateItemInput,
): Promise<ItemActionResult> {
  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", code: "invalid_input", message: "Revise os campos e tente novamente." };
  }

  const user = await getUserOrNull();
  if (!user) {
    return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };
  }

  const data = parsed.data;
  const payload =
    data.kind === "link"
      ? {
          kind: "link" as const,
          title: data.title,
          description: normalizeOptionalText(data.description),
          url: data.url,
          prompt_content: null,
        }
      : {
          kind: "prompt" as const,
          title: data.title,
          description: normalizeOptionalText(data.description),
          prompt_content: data.promptContent,
          url: null,
        };

  try {
    const supabase = await createServerSupabaseClient();
    const { data: row, error } = await supabase
      .from("items")
      .update(payload as never)
      .eq("id", data.id)
      .select("id")
      .maybeSingle();

    if (error) {
      logEvent({ action: "items.update", outcome: "error", errorCode: error.code ?? "update_failed" });
      return mapWriteError({ code: error.code, message: error.message });
    }
    if (!row) {
      return { status: "error", code: "not_found", message: "Item não encontrado." };
    }

    await syncItemTags(supabase, data.id, data.tagIds ?? []);

    logEvent({ action: "items.update", outcome: "success" });
    revalidateLibrary();
    return { status: "success", id: row.id };
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String((error as { code?: string }).code) : "unknown";
    logEvent({ action: "items.update", outcome: "error", errorCode: code });
    return mapWriteError(typeof error === "object" && error ? (error as { code?: string; message?: string }) : {});
  }
}

export async function deleteItemAction(input: { id: string }): Promise<ItemActionResult> {
  const parsed = itemIdSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", code: "invalid_input", message: "Item inválido." };
  }
  const user = await getUserOrNull();
  if (!user) {
    return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error, count } = await supabase
      .from("items")
      .delete({ count: "exact" })
      .eq("id", parsed.data.id);

    if (error) {
      logEvent({ action: "items.delete", outcome: "error", errorCode: error.code ?? "delete_failed" });
      return { status: "error", code: "save_failed", message: "Não foi possível excluir. Tente novamente." };
    }
    if (!count) {
      return { status: "error", code: "not_found", message: "Item não encontrado." };
    }
    logEvent({ action: "items.delete", outcome: "success" });
    revalidateLibrary();
    return { status: "success" };
  } catch {
    logEvent({ action: "items.delete", outcome: "error", errorCode: "unknown" });
    return { status: "error", code: "save_failed", message: "Não foi possível excluir. Tente novamente." };
  }
}

export async function toggleFavoriteAction(input: {
  id: string;
  favorite: boolean;
}): Promise<ItemActionResult> {
  const parsed = itemIdSchema.extend({ favorite: z.boolean() }).safeParse(input);
  if (!parsed.success) {
    return { status: "error", code: "invalid_input", message: "Item inválido." };
  }
  const user = await getUserOrNull();
  if (!user) {
    return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };
  }
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("items")
      .update({ favorite: parsed.data.favorite })
      .eq("id", parsed.data.id)
      .select("id")
      .maybeSingle();
    if (error) {
      logEvent({ action: "items.favorite", outcome: "error", errorCode: error.code ?? "update_failed" });
      return { status: "error", code: "save_failed", message: "Não foi possível atualizar. Tente novamente." };
    }
    if (!data) return { status: "error", code: "not_found", message: "Item não encontrado." };
    logEvent({ action: "items.favorite", outcome: "success" });
    revalidateLibrary();
    return { status: "success" };
  } catch {
    logEvent({ action: "items.favorite", outcome: "error", errorCode: "unknown" });
    return { status: "error", code: "save_failed", message: "Não foi possível atualizar. Tente novamente." };
  }
}

export async function toggleArchiveAction(input: {
  id: string;
  archived: boolean;
}): Promise<ItemActionResult> {
  const parsed = itemIdSchema.extend({ archived: z.boolean() }).safeParse(input);
  if (!parsed.success) {
    return { status: "error", code: "invalid_input", message: "Item inválido." };
  }
  const user = await getUserOrNull();
  if (!user) {
    return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };
  }
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("items")
      .update({ archived_at: parsed.data.archived ? new Date().toISOString() : null })
      .eq("id", parsed.data.id)
      .select("id")
      .maybeSingle();
    if (error) {
      logEvent({ action: "items.archive", outcome: "error", errorCode: error.code ?? "update_failed" });
      return { status: "error", code: "save_failed", message: "Não foi possível atualizar. Tente novamente." };
    }
    if (!data) return { status: "error", code: "not_found", message: "Item não encontrado." };
    logEvent({ action: "items.archive", outcome: "success" });
    revalidateLibrary();
    return { status: "success" };
  } catch {
    logEvent({ action: "items.archive", outcome: "error", errorCode: "unknown" });
    return { status: "error", code: "save_failed", message: "Não foi possível atualizar. Tente novamente." };
  }
}

export type ItemDetail = {
  id: string;
  kind: "link" | "prompt";
  title: string;
  description: string | null;
  url: string | null;
  prompt_content: string | null;
  favorite: boolean;
  archived_at: string | null;
  tag_ids: string[];
};

export type GetItemResult =
  | { status: "success"; item: ItemDetail }
  | { status: "error"; message: string };

export async function getItemAction(input: { id: string }): Promise<GetItemResult> {
  const parsed = itemIdSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: "Item inválido." };
  const user = await getUserOrNull();
  if (!user) return { status: "error", message: "Sessão expirada. Entre novamente." };

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("items")
      .select("id, kind, title, description, url, prompt_content, favorite, archived_at, item_tags(tag_id)")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (error || !data) {
      return { status: "error", message: "Item não encontrado." };
    }

    const tagIds = Array.isArray(data.item_tags)
      ? data.item_tags
          .map((t: { tag_id?: string }) => t.tag_id)
          .filter((v): v is string => typeof v === "string")
      : [];

    return {
      status: "success",
      item: {
        id: data.id,
        kind: data.kind,
        title: data.title,
        description: data.description ?? null,
        url: data.url ?? null,
        prompt_content: data.prompt_content ?? null,
        favorite: Boolean(data.favorite),
        archived_at: data.archived_at ?? null,
        tag_ids: tagIds,
      },
    };
  } catch {
    return { status: "error", message: "Não foi possível carregar o item." };
  }
}
