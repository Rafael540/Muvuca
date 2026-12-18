import { z } from "zod";

// Keep in sync with public.tag_color enum (0001_extensions_and_types.sql).
export const TAG_COLORS = [
  "slate",
  "indigo",
  "teal",
  "amber",
  "rose",
  "violet",
] as const;

export const TAG_COLOR_LABELS: Record<(typeof TAG_COLORS)[number], string> = {
  slate: "Ardósia",
  indigo: "Índigo",
  teal: "Verde-azulado",
  amber: "Âmbar",
  rose: "Rosa",
  violet: "Violeta",
};

export const tagColorSchema = z.enum(TAG_COLORS);
export type TagColor = z.infer<typeof tagColorSchema>;

const nameSchema = z.string().trim().min(1, "Nome obrigatório").max(80, "Nome muito longo");
const descriptionSchema = z
  .string()
  .trim()
  .max(280, "Descrição muito longa")
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

export const createTagSchema = z
  .object({
    name: nameSchema,
    color: tagColorSchema.optional().default("slate"),
    description: descriptionSchema,
    parentId: z.string().uuid().nullable().optional(),
  })
  .strict();

export type CreateTagInput = z.input<typeof createTagSchema>;

export const updateTagSchema = z
  .object({
    id: z.string().uuid(),
    name: nameSchema,
    color: tagColorSchema,
    description: descriptionSchema,
    parentId: z.string().uuid().nullable().optional(),
  })
  .strict()
  .refine((v) => v.parentId !== v.id, {
    message: "A tag não pode ser pai dela mesma.",
    path: ["parentId"],
  });

export type UpdateTagInput = z.input<typeof updateTagSchema>;

export const tagIdSchema = z.object({ id: z.string().uuid() }).strict();
