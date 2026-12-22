import { describe, expect, it } from "vitest";

import { resolvedThemeSchema, themePreferenceSchema } from "./schemas";

describe("theme preferences", () => {
  it("aceita temas suportados", () => {
    expect(themePreferenceSchema.parse("light")).toBe("light");
    expect(themePreferenceSchema.parse("dark")).toBe("dark");
    expect(themePreferenceSchema.parse("system")).toBe("system");
    expect(resolvedThemeSchema.parse("light")).toBe("light");
    expect(resolvedThemeSchema.parse("dark")).toBe("dark");
  });

  it("rejeita valores inválidos", () => {
    expect(themePreferenceSchema.safeParse("blue").success).toBe(false);
    expect(resolvedThemeSchema.safeParse("system").success).toBe(false);
  });
});
