import { z } from "zod";

export const TAG_COLORS = [
  "slate",
  "blue",
  "green",
  "amber",
  "rose",
  "violet",
] as const;

export const tagColorSchema = z.enum(TAG_COLORS);
export type TagColor = z.infer<typeof tagColorSchema>;

export const createTagSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    color: tagColorSchema.optional().default("slate"),
    description: z
      .string()
      .trim()
      .max(280)
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    parentId: z.string().uuid().nullable().optional(),
  })
  .strict();

export type CreateTagInput = z.input<typeof createTagSchema>;

export const updateTagSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(80),
    color: tagColorSchema,
    description: z
      .string()
      .trim()
      .max(280)
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    parentId: z.string().uuid().nullable().optional(),
  })
  .strict();

export type UpdateTagInput = z.input<typeof updateTagSchema>;

export const tagIdSchema = z.object({ id: z.string().uuid() }).strict();
