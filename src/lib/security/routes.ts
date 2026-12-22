import { safeRedirect } from "@/lib/security/redirect";

const STATIC_PATH_REGEX =
  /^\/(?:_next\/static|_next\/image|favicon\.ico|robots\.txt|sitemap\.xml)(?:\/|$)/;

export function isStaticAssetPath(pathname: string): boolean {
  return STATIC_PATH_REGEX.test(pathname);
}

export function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

export function isPublicAuthPath(pathname: string): boolean {
  return (
    isStaticAssetPath(pathname) ||
    pathname === "/login" ||
    pathname.startsWith("/auth/")
  );
}

export function buildLoginUrl(
  requestUrl: string,
  nextPath: string,
): URL {
  const url = new URL("/login", requestUrl);
  url.searchParams.set("next", safeRedirect(nextPath, "/"));
  return url;
}
