import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(),
}));

import { GET } from "./route";

const exchangeCodeForSession = vi.fn();

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "ci-public-key");
    vi.mocked(createServerClient).mockReturnValue({
      auth: { exchangeCodeForSession },
    } as never);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("redireciona para login com code ausente", async () => {
    const request = new NextRequest(
      "http://localhost:3000/auth/callback?next=%2Fimportar",
    );

    const response = await GET(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fimportar&error=1",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("redireciona para login com code inválido", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { code: "bad_code" } });
    const request = new NextRequest(
      "http://localhost:3000/auth/callback?code=bad&next=%2Fimportar",
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fimportar&error=1",
    );
  });

  it("aceita code válido e next interno", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const request = new NextRequest(
      "http://localhost:3000/auth/callback?code=ok&next=%2Fimportar",
    );

    const response = await GET(request);

    expect(exchangeCodeForSession).toHaveBeenCalledWith("ok");
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/importar",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("descarta next externo mesmo com code válido", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const request = new NextRequest(
      "http://localhost:3000/auth/callback?code=ok&next=%2F%2Fevil.com",
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });
});
