import { describe, expect, it } from "vitest";

import {
  createItemSchema,
  normalizeOptionalText,
  updateItemSchema,
} from "./schemas";

describe("item schemas", () => {
  it("accepts valid link payload and defaults tagIds", () => {
    const parsed = createItemSchema.parse({
      kind: "link",
      title: "  Meu link  ",
      description: "  desc  ",
      url: "https://example.com/path",
    });

    expect(parsed).toMatchObject({
      kind: "link",
      title: "Meu link",
      description: "desc",
      url: "https://example.com/path",
      tagIds: [],
    });
  });

  it("accepts valid prompt payload", () => {
    const parsed = createItemSchema.parse({
      kind: "prompt",
      title: "Prompt",
      promptContent: "  conteudo  ",
      tagIds: ["11111111-1111-4111-8111-111111111111"],
    });

    expect(parsed.kind).toBe("prompt");
    if (parsed.kind === "prompt") {
      expect(parsed.promptContent).toBe("conteudo");
      expect(parsed.tagIds).toHaveLength(1);
    }
  });

  it("preserves multiline prompt text and markup as plain content", () => {
    const content = "Contexto:\nUse este exemplo <img src=x onerror=alert(1)> como texto.\nResponda em português.";
    const parsed = createItemSchema.parse({
      kind: "prompt",
      title: "Seguro",
      promptContent: content,
    });

    expect(parsed.kind).toBe("prompt");
    if (parsed.kind === "prompt") expect(parsed.promptContent).toBe(content);
  });

  it("normalizes empty description to null", () => {
    const parsed = createItemSchema.parse({
      kind: "link",
      title: "T",
      url: "https://a.com",
      description: "   ",
    });
    expect(parsed.description).toBeNull();
  });

  it("rejects invalid link url", () => {
    expect(
      createItemSchema.safeParse({
        kind: "link",
        title: "T",
        url: "ftp://example.com",
      }).success,
    ).toBe(false);

    expect(
      createItemSchema.safeParse({
        kind: "link",
        title: "T",
        url: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("rejects missing required fields by kind", () => {
    expect(
      createItemSchema.safeParse({ kind: "link", title: "T" }).success,
    ).toBe(false);
    expect(
      createItemSchema.safeParse({ kind: "prompt", title: "T" }).success,
    ).toBe(false);
  });

  it("rejects over-limit fields and too many tags", () => {
    expect(
      createItemSchema.safeParse({
        kind: "prompt",
        title: "T",
        promptContent: "x".repeat(50001),
      }).success,
    ).toBe(false);

    const tooMany = Array.from(
      { length: 51 },
      (_, i) => `11111111-1111-4111-8111-${String(i + 1).padStart(12, "0")}`,
    );
    expect(
      createItemSchema.safeParse({
        kind: "link",
        title: "T",
        url: "https://a.com",
        tagIds: tooMany,
      }).success,
    ).toBe(false);
  });

  it("requires id on update and validates payload", () => {
    const ok = updateItemSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      kind: "link",
      title: "Novo",
      url: "https://example.com",
      description: null,
      tagIds: [],
    });
    expect(ok.id).toBe("11111111-1111-4111-8111-111111111111");

    expect(
      updateItemSchema.safeParse({
        kind: "link",
        title: "Novo",
        url: "https://example.com",
      }).success,
    ).toBe(false);
  });

  it("normalizeOptionalText trims and nulls empties", () => {
    expect(normalizeOptionalText("  hi  ")).toBe("hi");
    expect(normalizeOptionalText("   ")).toBeNull();
    expect(normalizeOptionalText(null)).toBeNull();
    expect(normalizeOptionalText(undefined)).toBeNull();
  });
});
