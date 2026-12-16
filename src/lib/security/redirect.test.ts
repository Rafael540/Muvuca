import { describe, expect, it } from "vitest";

import { buildLoginUrl } from "./routes";
import { safeRedirect } from "./redirect";

describe("safeRedirect", () => {
  it.each(["/", "/importar", "/favoritos?view=grid", "/"])(
    "aceita caminho interno %s",
    (value) => {
      expect(safeRedirect(value)).toBe(value);
    },
  );

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "/%2f%2fevil.com",
    "/%5cevil.com",
    " /importar",
  ])("rejeita caminho inseguro %s", (value) => {
    expect(safeRedirect(value)).toBe("/");
  });

  it("usa fallback quando ausente", () => {
    expect(safeRedirect(null)).toBe("/");
    expect(safeRedirect(undefined, "/login")).toBe("/login");
  });

  it("monta login com next sanitizado", () => {
    expect(buildLoginUrl("http://localhost:3000/importar", "//evil.com").search).toBe(
      "?next=%2F",
    );
  });
});
