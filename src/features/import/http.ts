import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import {
  copyAuthCacheHeaders,
  copyAuthCookies,
} from "@/lib/supabase/cookies";

export type ReadLimitedBodyResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; reason: "too_large" | "read_failed" };

export async function readLimitedBody(
  request: NextRequest,
  maxBytes: number,
): Promise<ReadLimitedBodyResult> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, reason: "too_large" };
  }

  if (!request.body) {
    return { ok: true, bytes: new Uint8Array(0) };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "read_failed" };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}

export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(request.url).origin);
  } catch {
    // URL inválida nunca autoriza.
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl) {
    try {
      allowedOrigins.add(new URL(siteUrl).origin);
    } catch {
      // Ignora configuração inválida; a origem da requisição continua valendo.
    }
  }

  return allowedOrigins.has(origin);
}

export function importJsonResponse(
  authResponse: NextResponse,
  body: unknown,
  status: number,
  options: { requestId: string; headers?: Record<string, string> },
): NextResponse {
  const response = NextResponse.json(body, { status });
  copyAuthCookies(authResponse, response);
  copyAuthCacheHeaders(authResponse, response);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Request-Id", options.requestId);
  for (const [name, value] of Object.entries(options.headers ?? {})) {
    response.headers.set(name, value);
  }
  return response;
}

export function formatAggregateCounts(counts: Record<string, number>): string {
  return Object.entries(counts)
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
}
