"use server";

import { revalidatePath } from "next/cache";

import { logEvent } from "@/lib/observability/logger";
import { getUserOrNull } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import {
  createTagSchema,
  tagIdSchema,
  updateTagSchema,
  type CreateTagInput,
  type UpdateTagInput,
} from "./schemas";

export type TagActionResult =
  | { status: "success"; id?: string }
  | {
      status: "error";
      code:
        | "invalid_input"
        | "unauthorized"
        | "not_found"
        | "duplicate_name"
        | "depth_exceeded"
        | "cycle"
        | "self_parent"
        | "save_failed";
      message: string;
    };

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/favoritos");
  revalidatePath("/arquivo");
  revalidatePath("/importar");
}

function mapTagError(error: { code?: string; message?: string }): TagActionResult {
  const msg = error.message ?? "";
  const code = error.code ?? "";
  if (code === "23505" || msg.includes("tags_owner_parent_name_key")) {
    return { status: "error", code: "duplicate_name", message: "Já existe uma tag com esse nome nesse nível." };
  }
  if (code === "23514" && msg.includes("tags_parent_not_self_check")) {
    return { status: "error", code: "self_parent", message: "A tag não pode ser pai dela mesma." };
  }
  if (msg.includes("tag_depth_exceeded")) {
    return { status: "error", code: "depth_exceeded", message: "A hierarquia de tags permite no máximo 5 níveis." };
  }
  if (msg.includes("tag_cycle_forbidden")) {
    return { status: "error", code: "cycle", message: "Não é possível mover uma tag para dentro da própria subárvore." };
  }
  if (msg.includes("parent_forbidden")) {
    return { status: "error", code: "save_failed", message: "Tag pai inválida ou não encontrada." };
  }
  if (msg.includes("owner_forbidden") || msg.includes("owner_immutable")) {
    return { status: "error", code: "not_found", message: "Tag não encontrada." };
  }
  if (msg.includes("autenticacao_required") || msg.includes("authentication_required")) {
    return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };
  }
  return { status: "error", code: "save_failed", message: "Não foi possível salvar a tag. Tente novamente." };
}

export async function createTagAction(input: CreateTagInput): Promise<TagActionResult> {
  const parsed = createTagSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message;
    return { status: "error", code: "invalid_input", message: first ?? "Revise os campos da tag." };
  }
  const user = await getUserOrNull();
  if (!user) return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };

  const { name, color, description, parentId } = parsed.data;
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("tags")
      .insert({
        name,
        color,
        description: description ?? null,
        parent_id: parentId ?? null,
      })
      .select("id")
      .single();
    if (error || !data) {
      logEvent({ action: "tags.create", outcome: "error", errorCode: error?.code ?? "insert_failed" });
      return mapTagError({ code: error?.code, message: error?.message });
    }
    logEvent({ action: "tags.create", outcome: "success" });
    revalidateAll();
    return { status: "success", id: data.id };
  } catch (error) {
    logEvent({ action: "tags.create", outcome: "error", errorCode: "unknown" });
    return mapTagError(typeof error === "object" && error ? (error as { code?: string; message?: string }) : {});
  }
}

export async function updateTagAction(input: UpdateTagInput): Promise<TagActionResult> {
  const parsed = updateTagSchema.safeParse(input);
  if (!parsed.success) {
    const self = parsed.error.issues.find((i) => i.path.join(".") === "parentId");
    if (self) return { status: "error", code: "self_parent", message: "A tag não pode ser pai dela mesma." };
    const first = parsed.error.issues[0]?.message;
    return { status: "error", code: "invalid_input", message: first ?? "Revise os campos da tag." };
  }
  const user = await getUserOrNull();
  if (!user) return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };

  const { id, name, color, description, parentId } = parsed.data;
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("tags")
      .update({
        name,
        color,
        description: description ?? null,
        parent_id: parentId ?? null,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) {
      logEvent({ action: "tags.update", outcome: "error", errorCode: error.code ?? "update_failed" });
      return mapTagError({ code: error.code, message: error.message });
    }
    if (!data) return { status: "error", code: "not_found", message: "Tag não encontrada." };
    logEvent({ action: "tags.update", outcome: "success" });
    revalidateAll();
    return { status: "success", id: data.id };
  } catch (error) {
    logEvent({ action: "tags.update", outcome: "error", errorCode: "unknown" });
    return mapTagError(typeof error === "object" && error ? (error as { code?: string; message?: string }) : {});
  }
}

export async function deleteTagAction(input: { id: string }): Promise<TagActionResult> {
  const parsed = tagIdSchema.safeParse(input);
  if (!parsed.success) return { status: "error", code: "invalid_input", message: "Tag inválida." };
  const user = await getUserOrNull();
  if (!user) return { status: "error", code: "unauthorized", message: "Sessão expirada. Entre novamente." };

  try {
    const supabase = await createServerSupabaseClient();
    // Deleting a parent tag cascades to child tags (FK on parent_id) and item_tags.
    // Items are preserved; only associations are removed.
    const { error, count } = await supabase
      .from("tags")
      .delete({ count: "exact" })
      .eq("id", parsed.data.id);
    if (error) {
      logEvent({ action: "tags.delete", outcome: "error", errorCode: error.code ?? "delete_failed" });
      return { status: "error", code: "save_failed", message: "Não foi possível excluir a tag." };
    }
    if (!count) return { status: "error", code: "not_found", message: "Tag não encontrada." };
    logEvent({ action: "tags.delete", outcome: "success" });
    revalidateAll();
    return { status: "success" };
  } catch {
    logEvent({ action: "tags.delete", outcome: "error", errorCode: "unknown" });
    return { status: "error", code: "save_failed", message: "Não foi possível excluir a tag." };
  }
}

export type TagRow = {
  id: string;
  name: string;
  color: string;
  description: string | null;
  parent_id: string | null;
  depth: number;
};

export async function listTagsAction(): Promise<
  { status: "success"; tags: TagRow[] } | { status: "error"; message: string }
> {
  const user = await getUserOrNull();
  if (!user) return { status: "error", message: "Sessão expirada. Entre novamente." };
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("tags")
      .select("id, name, color, description, parent_id, depth")
      .order("depth", { ascending: true })
      .order("name", { ascending: true })
      .limit(500);
    if (error) return { status: "error", message: "Não foi possível carregar tags." };
    return { status: "success", tags: (data ?? []) as TagRow[] };
  } catch {
    return { status: "error", message: "Não foi possível carregar tags." };
  }
}
