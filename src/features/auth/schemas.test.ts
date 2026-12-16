import { describe, expect, it } from "vitest";

import { signInSchema } from "./schemas";

describe("signInSchema", () => {
  it("apara e valida e-mail, com next padrão", () => {
    expect(signInSchema.parse({ email: "  user@example.com  " })).toEqual({
      email: "user@example.com",
      next: "/",
    });
  });

  it("rejeita campos desconhecidos", () => {
    expect(
      signInSchema.safeParse({
        email: "user@example.com",
        owner_id: "outro-usuario",
      }).success,
    ).toBe(false);
  });

  it("rejeita e-mail inválido e next longo", () => {
    expect(signInSchema.safeParse({ email: "nope" }).success).toBe(false);
    expect(
      signInSchema.safeParse({
        email: "user@example.com",
        next: "x".repeat(2049),
      }).success,
    ).toBe(false);
  });
});
