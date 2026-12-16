import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

import { getPublicEnv } from "@/lib/env";
import {
  getSupabaseCookieOptions,
  AUTH_CACHE_HEADER_NAMES,
} from "@/lib/supabase/cookies";

export function createRouteSupabaseClient(
  request: NextRequest,
  response: NextResponse,
) {
  const env = getPublicEnv();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: getSupabaseCookieOptions(),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, cacheHeaders) {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const name of AUTH_CACHE_HEADER_NAMES) {
            const value = cacheHeaders[name];
            if (value) response.headers.set(name, value);
          }
        },
      },
    },
  );
}
