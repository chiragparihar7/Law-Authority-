
import { z } from "zod";
import { CONTENT_STATUSES } from "../../models/shared/contentWorkflow.js";

const optionalText = z.string().trim().optional();

const slugSchema = z
  .string()
  .trim()
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Slug must contain lowercase letters, numbers, and hyphens.",
  });

const legalTermFields = {
  term: z.string().trim().min(1).max(120),
  slug: z.union([slugSchema, z.literal("")]).optional(),
  definition: z.string().trim().min(1).max(5000),
  language: z.string().trim().min(2).max(10).optional(),
  sourceUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
  // `status` is not accepted: terms start as drafts and change state only
  // through the legal-review workflow endpoints.
};

export const createLegalTermSchema = z.object(legalTermFields);

export const updateLegalTermSchema = z
  .object(legalTermFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const legalTermListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  language: z.string().trim().optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
});

export type CreateLegalTermInput = z.infer<
  typeof createLegalTermSchema
>;

export type UpdateLegalTermInput = z.infer<
  typeof updateLegalTermSchema
>;

export type LegalTermListQuery = z.infer<
  typeof legalTermListQuerySchema
>;
