import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { consumeRateLimit } from "./rate-limit";

function makeClient(options: {
  events?: Array<{ created_at: string }>;
  selectError?: unknown;
  insertError?: unknown;
}) {
  const inserts: unknown[] = [];
  const client = {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            gte: vi.fn(() => ({
              order: vi.fn(() => ({
                limit: vi.fn(async () => ({
                  data: options.events ?? [],
                  error: options.selectError ?? null,
                })),
              })),
            })),
          })),
        })),
      })),
      insert: vi.fn(async (value: unknown) => {
        inserts.push(value);
        return { error: options.insertError ?? null };
      }),
    })),
  };
  return { client: client as unknown as SupabaseClient, inserts };
}

describe("rate limit por usuário", () => {
  const now = new Date("2026-12-16T12:00:00.000Z");

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("permite e registra evento abaixo do limite", async () => {
    const { client, inserts } = makeClient({
      events: [{ created_at: "2026-12-16T11:59:30.000Z" }],
    });

    const result = await consumeRateLimit(client, "user-a", "import.preview", {
      limit: 5,
      windowSeconds: 60,
      now,
    });

    expect(result).toEqual({ allowed: true, remaining: 3 });
    expect(inserts).toHaveLength(1);
  });

  it("bloqueia acima do limite e calcula Retry-After", async () => {
    const { client, inserts } = makeClient({
      events: [
        { created_at: "2026-12-16T11:59:20.000Z" },
        { created_at: "2026-12-16T11:59:25.000Z" },
        { created_at: "2026-12-16T11:59:30.000Z" },
      ],
    });

    const result = await consumeRateLimit(client, "user-a", "import.preview", {
      limit: 3,
      windowSeconds: 60,
      now,
    });

    expect(result).toEqual({ allowed: false, retryAfterSeconds: 20 });
    expect(inserts).toHaveLength(0);
  });

  it("falha fechado quando banco retorna erro", async () => {
    const { client } = makeClient({ selectError: { message: "db down" } });
    await expect(
      consumeRateLimit(client, "user-a", "import.confirm", { now }),
    ).rejects.toThrow("rate_limit_unavailable");

    const insertFailure = makeClient({ insertError: { message: "boom" } });
    await expect(
      consumeRateLimit(insertFailure.client, "user-a", "import.confirm", { now }),
    ).rejects.toThrow("rate_limit_unavailable");
  });
});
