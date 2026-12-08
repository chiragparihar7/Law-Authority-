import { z } from "zod";

export const SOURCE_TYPES = ["official", "court", "government", "secondary", "other"] as const;

const httpUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Source URL must be a valid http or https URL");

const sourceFields = {
  title: z.string().trim().min(3).max(240),
  publisher: z.string().trim().max(240).optional(),
  url: httpUrl,
  sourceType: z.enum(SOURCE_TYPES).default("official"),
  accessedAt: z.coerce.date().optional(),
  reliabilityNotes: z.string().trim().max(2000).optional(),
};

export const createSourceSchema = z.object(sourceFields).strict();

export const updateSourceSchema = z
  .object({
    ...sourceFields,
    sourceType: z.enum(SOURCE_TYPES),
    // Empty strings clear optional fields.
    publisher: z.string().trim().max(240).optional(),
    reliabilityNotes: z.string().trim().max(2000).optional(),
    accessedAt: z.union([z.literal(""), z.coerce.date()]).optional(),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const listSourcesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  sourceType: z.enum(SOURCE_TYPES).optional(),
});

export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type UpdateSourceInput = z.infer<typeof updateSourceSchema>;
