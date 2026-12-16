import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import {
  confirmImportSchema,
  importResultSchema,
  type ConfirmImportInput,
  type ImportResult,
} from "./schemas";
import { ImportServiceError } from "./preview-service";

const rpcErrorCodeSchema = z.object({
  message: z.string().optional(),
});

function mapRpcError(error: unknown): ImportServiceError {
  let message = "";
  if (error instanceof Error) {
    message = error.message;
  } else {
    const parsed = rpcErrorCodeSchema.safeParse(error);
    message = parsed.success ? (parsed.data.message ?? "") : "";
  }

  if (message.includes("import_session_invalid")) {
    return new ImportServiceError("session_invalid");
  }
  if (
    message.includes("invalid_import_payload") ||
    message.includes("invalid_duplicate_decisions") ||
    message.includes("import_node_limit_exceeded") ||
    message.includes("authentication_required")
  ) {
    return new ImportServiceError("invalid_payload");
  }
  return new ImportServiceError("confirm_failed");
}

export async function confirmImportBatch(
  supabase: SupabaseClient,
  input: ConfirmImportInput,
): Promise<ImportResult> {
  const parsedInput = confirmImportSchema.safeParse(input);
  if (!parsedInput.success) {
    throw new ImportServiceError("invalid_payload");
  }

  const { data, error } = await supabase.rpc("import_bookmarks_batch", {
    p_session_id: parsedInput.data.sessionId,
    p_duplicate_decisions: parsedInput.data.duplicateDecisions,
  });

  if (error) {
    throw mapRpcError(error);
  }

  const result = importResultSchema.safeParse(data);
  if (!result.success) {
    throw new ImportServiceError("confirm_failed");
  }

  return result.data;
}
