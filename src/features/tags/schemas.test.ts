import { describe, expect, it } from "vitest";

import { createTagSchema, updateTagSchema } from "./schemas";

describe("tag schemas", () => {
  it("creates valid tag with defaults", () => {
    const parsed = createTagSchema.parse({ name: "  Design  " });
    expect(parsed.name).toBe("Design");
    expect(parsed.color).toBe("slate");
    expect(parsed.parentId).toBeUndefined();
  });

  it("normalizes empty description to null", () => {
    const parsed = createTagSchema.parse({ name: "Dev", description: "   " });
    expect(parsed.description).toBeNull();
  });

  it("rejects invalid color", () => {
    const res = createTagSchema.safeParse({ name: "X", color: "green" });
    expect(res.success).toBe(false);
  });

  it("rejects over-limit name/description", () => {
    expect(createTagSchema.safeParse({ name: "a".repeat(81) }).success).toBe(false);
    expect(createTagSchema.safeParse({ name: "ok", description: "a".repeat(281) }).success).toBe(false);
  });

  it("rejects self-parent on update", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const res = updateTagSchema.safeParse({
      id,
      name: "Tag",
      color: "slate",
      parentId: id,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid update", () => {
    const res = updateTagSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Nova",
      color: "indigo",
      description: "desc",
      parentId: "22222222-2222-4222-8222-222222222222",
    });
    expect(res.parentId).toBe("22222222-2222-4222-8222-222222222222");
  });
});
