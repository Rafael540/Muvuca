import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export const RATE_LIMIT_WINDOW_SECONDS = 60;
export const RATE_LIMIT_MAX_REQUESTS = 5;

export type RateLimitAction = "import.preview" | "import.confirm";

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number };

export async function consumeRateLimit(
  supabase: SupabaseClient,
  userId: string,
  action: RateLimitAction,
  options: {
    limit?: number;
    windowSeconds?: number;
    now?: Date;
  } = {},
): Promise<RateLimitResult> {
  const limit = options.limit ?? RATE_LIMIT_MAX_REQUESTS;
  const windowSeconds = options.windowSeconds ?? RATE_LIMIT_WINDOW_SECONDS;
  const now = options.now ?? new Date();
  const windowStart = new Date(now.getTime() - windowSeconds * 1000).toISOString();

  const { data, error } = await supabase
    .from("rate_limit_events")
    .select("created_at")
    .eq("owner_id", userId)
    .eq("action", action)
    .gte("created_at", windowStart)
    .order("created_at", { ascending: true })
    .limit(limit + 1);

  if (error) {
    throw new Error("rate_limit_unavailable");
  }

  const rows = Array.isArray(data) ? data : [];
  if (rows.length >= limit) {
    const oldest = rows[0] as { created_at?: unknown } | undefined;
    const oldestMs =
      typeof oldest?.created_at === "string"
        ? Date.parse(oldest.created_at)
        : Number.NaN;
    const elapsedMs = Number.isFinite(oldestMs)
      ? Math.max(0, now.getTime() - oldestMs)
      : 0;
    const retryAfterSeconds = Math.max(
      1,
      Math.min(windowSeconds, Math.ceil((windowSeconds * 1000 - elapsedMs) / 1000)),
    );
    return { allowed: false, retryAfterSeconds };
  }

  const { error: insertError } = await supabase.from("rate_limit_events").insert({
    owner_id: userId,
    action,
    created_at: now.toISOString(),
  });

  if (insertError) {
    throw new Error("rate_limit_unavailable");
  }

  return { allowed: true, remaining: Math.max(0, limit - rows.length - 1) };
}
