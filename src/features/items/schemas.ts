import { z } from "zod";

const trimmed = (max: number) =>
  z.string().trim().min(1).max(max);

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

export const itemKindSchema = z.enum(["link", "prompt"]);
export type ItemKind = z.infer<typeof itemKindSchema>;

export const createLinkSchema = z
  .object({
    kind: z.literal("link"),
    title: trimmed(200),
    description: optionalTrimmed(500),
    url: z
      .string()
      .trim()
      .max(2000)
      .url()
      .refine((v) => /^https?:\/\//i.test(v), "URL deve começar com http:// ou https://"),
    tagIds: z.array(z.string().uuid()).max(50).optional().default([]),
  })
  .strict();

export const createPromptSchema = z
  .object({
    kind: z.literal("prompt"),
    title: trimmed(200),
    description: optionalTrimmed(500),
    promptContent: z.string().trim().min(1).max(50000),
    tagIds: z.array(z.string().uuid()).max(50).optional().default([]),
  })
  .strict();

export const createItemSchema = z.discriminatedUnion("kind", [
  createLinkSchema,
  createPromptSchema,
]);

export type CreateItemInput = z.input<typeof createItemSchema>;

export const updateLinkSchema = createLinkSchema.extend({
  id: z.string().uuid(),
});
export const updatePromptSchema = createPromptSchema.extend({
  id: z.string().uuid(),
});

export const updateItemSchema = z.discriminatedUnion("kind", [
  updateLinkSchema,
  updatePromptSchema,
]);

export type UpdateItemInput = z.input<typeof updateItemSchema>;

export const itemIdSchema = z.object({ id: z.string().uuid() }).strict();

export function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value == null) return null;
  const t = value.trim();
  return t === "" ? null : t;
}
