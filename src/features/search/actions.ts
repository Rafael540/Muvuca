"use server";

import { logEvent } from "@/lib/observability/logger";
import { getUserOrNull } from "@/lib/security/auth-guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import {
  decodeCursor,
  runSearchQuery,
  type CursorPayload,
} from "./query";
import {
  searchFiltersSchema,
  type SearchFiltersInput,
  type SearchItem,
} from "./schemas";

export type SearchActionResult =
  | {
      status: "success";
      items: SearchItem[];
      total: number;
      nextCursor: string | null;
    }
  | {
      status: "error";
      code: "invalid_input" | "invalid_cursor" | "unauthorized" | "query_failed";
      message: string;
    };

export async function searchLibraryAction(
  input: SearchFiltersInput,
): Promise<SearchActionResult> {
  const parsed = searchFiltersSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      code: "invalid_input",
      message: "Filtros de busca inválidos. Revise os campos e tente novamente.",
    };
  }

  const filters = parsed.data;
  const user = await getUserOrNull();
  if (!user) {
    logEvent({
      action: "search.library",
      outcome: "error",
      errorCode: "unauthorized",
    });
    return {
      status: "error",
      code: "unauthorized",
      message: "Sessão expirada. Entre novamente para buscar.",
    };
  }

  let cursor: CursorPayload | null = null;
  if (filters.cursor) {
    cursor = decodeCursor(filters.cursor, filters.sort);
    if (!cursor) {
      return {
        status: "error",
        code: "invalid_cursor",
        message: "Paginação inválida. Recarregue os resultados.",
      };
    }
  }

  try {
    const supabase = await createServerSupabaseClient();
    const result = await runSearchQuery(supabase, filters, cursor);

    logEvent({
      action: "search.library",
      outcome: "success",
      counts: result.items.length,
    });

    return {
      status: "success",
      items: result.items,
      total: result.total,
      nextCursor: result.nextCursor,
    };
  } catch (error) {
    const errorCode =
      error instanceof Error ? error.message.slice(0, 80) : "unknown";
    logEvent({
      action: "search.library",
      outcome: "error",
      errorCode,
    });
    return {
      status: "error",
      code: "query_failed",
      message: "Não foi possível buscar agora. Tente novamente.",
    };
  }
}
