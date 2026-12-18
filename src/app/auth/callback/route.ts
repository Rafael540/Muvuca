import { NextResponse, type NextRequest } from "next/server";

import { logEvent } from "@/lib/observability/logger";
import { buildLoginUrl } from "@/lib/security/routes";
import { safeRedirect } from "@/lib/security/redirect";
import {
  copyAuthCacheHeaders,
  copyAuthCookies,
} from "@/lib/supabase/cookies";
import { createRouteSupabaseClient } from "@/lib/supabase/route";

function redirectToLogin(
  request: NextRequest,
  next: string,
  source?: NextResponse,
): NextResponse {
  const loginUrl = buildLoginUrl(request.url, next);
  loginUrl.searchParams.set("error", "1");
  const response = NextResponse.redirect(loginUrl);
  response.headers.set("Cache-Control", "private, no-store");
  if (source) {
    copyAuthCacheHeaders(source, response);
    copyAuthCookies(source, response);
  }
  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeRedirect(request.nextUrl.searchParams.get("next"), "/");

  if (!code) {
    logEvent({
      action: "auth.callback",
      outcome: "error",
      errorCode: "missing_code",
    });
    return redirectToLogin(request, next);
  }

  const response = NextResponse.redirect(new URL(next, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  const supabase = createRouteSupabaseClient(request, response);
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    logEvent({
      action: "auth.callback",
      outcome: "error",
      errorCode: error.code,
    });
    return redirectToLogin(request, next, response);
  }

  logEvent({ action: "auth.callback", outcome: "success" });
  return response;
}
