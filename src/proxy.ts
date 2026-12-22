import { NextRequest, NextResponse } from "next/server";

import { buildCsp, buildSecurityHeaders } from "@/lib/security/headers";
import {
  buildLoginUrl,
  isApiPath,
  isPublicAuthPath,
  isStaticAssetPath,
} from "@/lib/security/routes";
import {
  copyAuthCacheHeaders,
  copyAuthCookies,
} from "@/lib/supabase/cookies";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (isStaticAssetPath(pathname)) {
    return NextResponse.next();
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isProduction = process.env.NODE_ENV === "production";
  const csp = buildCsp(nonce, isProduction);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const requestWithNonce = new NextRequest(request, {
    headers: requestHeaders,
  });
  const { response: authResponse, user } = await updateSupabaseSession(
    requestWithNonce,
  );

  const response =
    user || isPublicAuthPath(pathname) || isApiPath(pathname)
      ? authResponse
      : NextResponse.redirect(
          buildLoginUrl(request.url, `${pathname}${request.nextUrl.search}`),
        );

  if (response !== authResponse) {
    copyAuthCacheHeaders(authResponse, response);
    copyAuthCookies(authResponse, response);
  }

  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  for (const [name, value] of Object.entries(
    buildSecurityHeaders({ isProduction }),
  )) {
    response.headers.set(name, value);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
