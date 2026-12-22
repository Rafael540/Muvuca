import { beforeEach, describe, expect, it, vi } from "vitest";

import { signOutAction } from "./actions";

const mocks = vi.hoisted(() => ({
  createServerSupabaseClient: vi.fn(),
  logEvent: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`);
  }),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: mocks.createServerSupabaseClient,
}));
vi.mock("@/lib/observability/logger", () => ({ logEvent: mocks.logEvent }));

describe("signOutAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createServerSupabaseClient.mockResolvedValue({
      auth: { signOut: mocks.signOut },
    });
  });

  it("redireciona após o provedor confirmar o encerramento", async () => {
    mocks.signOut.mockResolvedValue({ error: null });

    await expect(signOutAction({ status: "idle" })).rejects.toThrow("redirect:/login");
    expect(mocks.redirect).toHaveBeenCalledWith("/login");
    expect(mocks.logEvent).toHaveBeenCalledWith(
      expect.objectContaining({ action: "auth.sign_out", outcome: "success" }),
    );
  });

  it("mantém a tela e informa quando o provedor falha", async () => {
    mocks.signOut.mockResolvedValue({ error: { code: "AUTH_FAILURE" } });

    await expect(signOutAction({ status: "idle" })).resolves.toEqual({
      status: "error",
      message: "Não foi possível encerrar a sessão. Tente novamente.",
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.logEvent).toHaveBeenCalledWith(
      expect.objectContaining({ action: "auth.sign_out", outcome: "error" }),
    );
  });
});
