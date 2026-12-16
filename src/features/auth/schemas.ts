import { z } from "zod";

export const signInSchema = z
  .object({
    email: z.string().trim().email(),
    next: z.string().max(2048).optional().default("/"),
  })
  .strict();

export type SignInInput = z.infer<typeof signInSchema>;
