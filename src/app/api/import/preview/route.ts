import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import {
  formatAggregateCounts,
  importJsonResponse,
  isSameOriginRequest,
  readLimitedBody,
} from "@/features/import/http";
import { createImportPreview, ImportServiceError } from "@/features/import/preview-service";
import {
  isAllowedImportContentType,
  isAllowedImportFilename,
  MAX_IMPORT_BYTES,
} from "@/features/import/schemas";
import { logEvent } from "@/lib/observability/logger";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { createRouteSupabaseClient } from "@/lib/supabase/route";

export const dynamic = "force-dynamic";

const ACTION = "import.preview";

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

function serviceErrorStatus(code: ImportServiceError["code"]): {
  status: number;
  code: string;
  message: string;
} {
  switch (code) {
    case "file_too_large":
      return {
        status: 413,
        code: "file_too_large",
        message: "Arquivo acima de 5 MB. Escolha um HTML de favoritos menor.",
      };
    case "node_limit_exceeded":
      return {
        status: 422,
        code: "node_limit_exceeded",
        message: "O arquivo tem mais de 25.000 itens/pastas. Reduza o arquivo e tente novamente.",
      };
    case "nesting_limit_exceeded":
      return {
        status: 422,
        code: "nesting_limit_exceeded",
        message: "A estrutura do HTML é profunda demais para importar com segurança.",
      };
    case "empty_file":
      return {
        status: 422,
        code: "empty_file",
        message: "O arquivo está vazio. Exporte novamente os favoritos.",
      };
    case "parse_failed":
      return {
        status: 422,
        code: "parse_failed",
        message: "Não foi possível ler o HTML de favoritos. Verifique o arquivo e tente novamente.",
      };
    default:
      return {
        status: 500,
        code: "preview_failed",
        message: "Não foi possível gerar a prévia agora. Tente novamente em instantes.",
      };
  }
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
      "Entre novamente para importar favoritos.",
    );
  }

  const filename = request.nextUrl.searchParams.get("filename") ?? "";
  const contentType = request.headers.get("content-type") ?? "";
  if (
    !isAllowedImportFilename(filename) ||
    !isAllowedImportContentType(contentType)
  ) {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "unsupported_file_type",
    });
    return errorResponse(
      authResponse,
      requestId,
      415,
      "unsupported_file_type",
      "Envie um arquivo .html exportado pelos favoritos do navegador.",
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
        "Muitas importações em pouco tempo. Aguarde antes de tentar novamente.",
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

  const body = await readLimitedBody(request, MAX_IMPORT_BYTES);
  if (!body.ok) {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: body.reason === "too_large" ? "file_too_large" : "body_read_failed",
    });
    if (body.reason === "too_large") {
      return errorResponse(
        authResponse,
        requestId,
        413,
        "file_too_large",
        "Arquivo acima de 5 MB. Escolha um HTML de favoritos menor.",
      );
    }
    return errorResponse(
      authResponse,
      requestId,
      400,
      "body_read_failed",
      "Não foi possível ler o arquivo enviado. Tente novamente.",
    );
  }

  let html: string;
  try {
    html = new TextDecoder("utf-8").decode(body.bytes);
  } catch {
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: "decode_failed",
    });
    return errorResponse(
      authResponse,
      requestId,
      422,
      "decode_failed",
      "O arquivo precisa estar em UTF-8. Exporte novamente os favoritos.",
    );
  }

  try {
    const preview = await createImportPreview(supabase, user.id, html);
    logEvent({
      requestId,
      action: ACTION,
      outcome: "success",
      sessionId: preview.sessionId,
      counts: formatAggregateCounts({
        folders: preview.stats.folders,
        links: preview.stats.links,
        duplicates: preview.stats.duplicates,
        rejected: preview.stats.rejected,
        flattened: preview.stats.flattenedFolders,
      }),
    });
    return importJsonResponse(authResponse, preview, 200, { requestId });
  } catch (error) {
    const code = error instanceof ImportServiceError ? error.code : "parse_failed";
    const mapped = serviceErrorStatus(code);
    logEvent({
      requestId,
      action: ACTION,
      outcome: "error",
      errorCode: mapped.code,
    });
    return errorResponse(
      authResponse,
      requestId,
      mapped.status,
      mapped.code,
      mapped.message,
    );
  }
}
