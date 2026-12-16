import type { CookieOptionsWithName } from "@supabase/ssr";
import type { NextResponse } from "next/server";

export const AUTH_CACHE_HEADER_NAMES = [
  "cache-control",
  "expires",
  "pragma",
] as const;

export function getSupabaseCookieOptions(): CookieOptionsWithName {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export function copyAuthCacheHeaders(
  source: NextResponse,
  target: NextResponse,
): void {
  for (const name of AUTH_CACHE_HEADER_NAMES) {
    const value = source.headers.get(name);
    if (value) target.headers.set(name, value);
  }
}

export function copyAuthCookies(
  source: NextResponse,
  target: NextResponse,
): void {
  for (const cookie of source.cookies.getAll()) {
    const { name, value, ...options } = cookie;
    target.cookies.set(name, value, options);
  }
}
