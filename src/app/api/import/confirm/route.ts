import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { confirmImportBatch } from "@/features/import/confirm-service";
import {
  formatAggregateCounts,
  importJsonResponse,
  isSameOriginRequest,
  readLimitedBody,
} from "@/features/import/http";
import { ImportServiceError } from "@/features/import/preview-service";
import {
  confirmImportSchema,
  MAX_CONFIRM_BODY_BYTES,
} from "@/features/import/schemas";
import { logEvent } from "@/lib/observability/logger";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { createRouteSupabaseClient } from "@/lib/supabase/route";

export const dynamic = "force-dynamic";

const ACTION = "import.confirm";

function errorResponse(
  authResponse: NextResponse,
  requestId: string,
  status: number,
  code: string,
  message: string,
  headers?: Record<string, string>,
): NextResponse {
  return importJsonResponse(
    authResponse,
    { error: { code, message } },
    status,
    { requestId, headers },
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = randomUUID();
  const authResponse = NextResponse.next();

  if (!isSameOriginRequest(request)) {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "invalid_origin",
    });
    return errorResponse(
      authResponse,
      requestId,
      403,
      "invalid_origin",
      "Origem da requisição não permitida.",
    );
  }

  const supabase = createRouteSupabaseClient(request, authResponse);
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "unauthorized",
    });
    return errorResponse(
      authResponse,
      requestId,
      401,
      "unauthorized",
      "Entre novamente para confirmar a importação.",
    );
  }

  try {
    const rateLimit = await consumeRateLimit(supabase, user.id, ACTION);
    if (!rateLimit.allowed) {
      logEvent({
        requestId,
        action: ACTION,
        outcome: "error",
        errorCode: "rate_limited",
      });
      return errorResponse(
        authResponse,
        requestId,
        429,
        "rate_limited",
        "Muitas confirmações em pouco tempo. Aguarde antes de tentar novamente.",
        { "Retry-After": String(rateLimit.retryAfterSeconds) },
      );
    }
  } catch {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "rate_limit_unavailable",
    });
    return errorResponse(
      authResponse,
      requestId,
      503,
      "rate_limit_unavailable",
      "Não foi possível validar o limite de uso agora. Tente novamente em instantes.",
    );
  }

  const body = await readLimitedBody(request, MAX_CONFIRM_BODY_BYTES);
  if (!body.ok) {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: body.reason === "too_large" ? "body_too_large" : "body_read_failed",
    });
    return errorResponse(
      authResponse,
      requestId,
      body.reason === "too_large" ? 413 : 400,
      body.reason === "too_large" ? "body_too_large" : "body_read_failed",
      body.reason === "too_large"
        ? "Requisição de confirmação grande demais."
        : "Não foi possível ler a confirmação. Tente novamente.",
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(new TextDecoder("utf-8").decode(body.bytes));
  } catch {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "invalid_json",
    });
    return errorResponse(
      authResponse,
      requestId,
      400,
      "invalid_json",
      "Confirmação inválida. Volte à prévia e tente novamente.",
    );
  }

  const parsed = confirmImportSchema.safeParse(rawJson);
  if (!parsed.success) {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "invalid_payload",
    });
    return errorResponse(
      authResponse,
      requestId,
      400,
      "invalid_payload",
      "Confirmação inválida. Volte à prévia e tente novamente.",
    );
  }

  try {
    const result = await confirmImportBatch(supabase, parsed.data);
    logEvent({
      requestId,
      action: ACTION,
      outcome: "success",
      sessionId: result.sessionId,
      counts: formatAggregateCounts({
        imported: result.imported,
        skipped: result.skipped,
        associated: result.associated,
        rejected: result.rejected,
        tagsCreated: result.tagsCreated,
      }),
    });
    return importJsonResponse(authResponse, result, 200, { requestId });
  } catch (error) {
    const code = error instanceof ImportServiceError ? error.code : "confirm_failed";
    if (code === "session_invalid") {
      logEvent({
        requestId,
        action: ACTION,
        outcome: "error",
        errorCode: "session_invalid",
        sessionId: parsed.data.sessionId,
      });
      return errorResponse(
        authResponse,
        requestId,
        409,
        "session_invalid",
        "Sessão de importação inválida ou expirada. Gere uma nova prévia.",
      );
    }
    if (code === "invalid_payload") {
      logEvent({
        requestId,
        action: ACTION,
        outcome: "error",
        errorCode: "invalid_payload",
        sessionId: parsed.data.sessionId,
      });
      return errorResponse(
        authResponse,
        requestId,
        422,
        "invalid_payload",
        "Os dados da prévia não puderam ser importados. Gere uma nova prévia.",
      );
    }
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "confirm_failed",
      sessionId: parsed.data.sessionId,
    });
    return errorResponse(
      authResponse,
      requestId,
      500,
      "confirm_failed",
      "Não foi possível concluir a importação. Nenhum item foi gravado; tente novamente.",
    );
  }
}
