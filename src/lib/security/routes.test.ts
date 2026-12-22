import { describe, expect, it } from "vitest";

import { buildLoginUrl, isApiPath, isPublicAuthPath } from "./routes";

describe("security routes", () => {
  it("identifica rotas /api sem confundir com prefixos parecidos", () => {
    expect(isApiPath("/api")).toBe(true);
    expect(isApiPath("/api/import/preview")).toBe(true);
    expect(isApiPath("/api/import/confirm")).toBe(true);
    expect(isApiPath("/apicultura")).toBe(false);
    expect(isApiPath("/")).toBe(false);
  });

  it("mantém apenas rotas de auth e estáticas como públicas", () => {
    expect(isPublicAuthPath("/login")).toBe(true);
    expect(isPublicAuthPath("/auth/callback")).toBe(true);
    expect(isPublicAuthPath("/api/import/preview")).toBe(false);
    expect(isPublicAuthPath("/favoritos")).toBe(false);
  });

  it("preserva query string interna em buildLoginUrl e rejeita redirect externo", () => {
    const internal = buildLoginUrl(
      "https://muvuca.example/",
      "/favoritos?tag=123&exact=1",
    );
    expect(internal.pathname).toBe("/login");
    expect(internal.searchParams.get("next")).toBe(
      "/favoritos?tag=123&exact=1",
    );

    const external = buildLoginUrl(
      "https://muvuca.example/",
      "https://evil.example/steal",
    );
    expect(external.searchParams.get("next")).toBe("/");
  });
});
