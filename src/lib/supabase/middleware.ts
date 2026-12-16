import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { getPublicEnv } from "@/lib/env";
import {
  getSupabaseCookieOptions,
  AUTH_CACHE_HEADER_NAMES,
} from "@/lib/supabase/cookies";

function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(({ name }) => name.includes("-auth-token"));
}

export async function updateSupabaseSession(request: NextRequest): Promise<{
  response: NextResponse;
  user: User | null;
}> {
  let response = NextResponse.next({ request });

  if (!hasAuthCookie(request)) {
    return { response, user: null };
  }

  const env = getPublicEnv();
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: getSupabaseCookieOptions(),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, cacheHeaders) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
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

  const { data, error } = await supabase.auth.getUser();
  if (error) return { response, user: null };
  return { response, user: data.user };
}
