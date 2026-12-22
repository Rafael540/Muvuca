import { describe, expect, it } from "vitest";

import {
  resolveThemePreference,
  resolvedThemeSchema,
  themePreferenceSchema,
} from "./schemas";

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

  it("usa o tema da conta; para conta nova, usa cookie ou claro como padrão", () => {
    expect(resolveThemePreference("dark", "light")).toBe("dark");
    expect(resolveThemePreference(null, "dark")).toBe("dark");
    expect(resolveThemePreference(null, null)).toBe("light");
    expect(resolveThemePreference("system", "dark")).toBe("dark");
  });
});
