import { beforeEach, describe, expect, it, vi } from "vitest";

import { setThemePreferenceAction } from "./actions";
import { getThemePreference } from "./queries";

const mocks = vi.hoisted(() => ({
  currentUser: "user-a" as string | null,
  rows: new Map<string, { theme: string }>(),
  getUserOrNull: vi.fn(),
  createServerSupabaseClient: vi.fn(),
  logEvent: vi.fn(),
}));

vi.mock("@/lib/security/auth-guard", () => ({ getUserOrNull: mocks.getUserOrNull }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: mocks.createServerSupabaseClient,
}));
vi.mock("@/lib/observability/logger", () => ({ logEvent: mocks.logEvent }));
vi.mock("server-only", () => ({}));

function createClient() {
  return {
    from: (table: string) => {
      if (table !== "user_preferences") throw new Error(`Unexpected table: ${table}`);
      return {
        upsert: async (row: { owner_id: string; theme: string }) => {
          if (row.owner_id !== mocks.currentUser) {
            return { error: { code: "42501" } };
          }
          mocks.rows.set(row.owner_id, { theme: row.theme });
          return { error: null };
        },
        select: () => ({
          eq: (_column: string, ownerId: string) => ({
            maybeSingle: async () => ({
              data: ownerId === mocks.currentUser ? mocks.rows.get(ownerId) ?? null : null,
              error: null,
            }),
          }),
        }),
      };
    },
  };
}

describe("preferência de tema por conta", () => {
  beforeEach(() => {
    mocks.currentUser = "user-a";
    mocks.rows.clear();
    mocks.getUserOrNull.mockImplementation(async () =>
      mocks.currentUser ? { id: mocks.currentUser } : null,
    );
    mocks.createServerSupabaseClient.mockImplementation(async () => createClient());
    mocks.logEvent.mockReset();
  });

  it("restaura o tema em outra sessão da mesma conta e isola outra conta", async () => {
    expect(await getThemePreference()).toBeNull();
    await expect(setThemePreferenceAction("dark")).resolves.toEqual({ status: "success" });

    // Uma nova sessão é representada por uma nova consulta autenticada do mesmo usuário.
    expect(await getThemePreference()).toBe("dark");
    mocks.currentUser = "user-b";
    expect(await getThemePreference()).toBeNull();

    await expect(setThemePreferenceAction("light")).resolves.toEqual({ status: "success" });
    mocks.currentUser = "user-a";
    expect(await getThemePreference()).toBe("dark");
  });

  it("exige sessão e rejeita valores fora dos temas documentados", async () => {
    mocks.currentUser = null;
    await expect(setThemePreferenceAction("dark")).resolves.toMatchObject({ status: "error" });
    expect(mocks.rows.size).toBe(0);

    mocks.currentUser = "user-a";
    await expect(setThemePreferenceAction("system" as "light")).resolves.toMatchObject({
      status: "error",
      message: "Preferência de tema inválida.",
    });
    expect(mocks.rows.size).toBe(0);
  });
});
