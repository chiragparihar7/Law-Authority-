
import { z } from "zod";
import { CONTENT_STATUSES } from "../../models/shared/contentWorkflow.js";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

const slugSchema = z
  .string()
  .trim()
  .min(3)
  .max(180)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase, hyphenated slug");

const canonicalUrlSchema = z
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
  }, "Canonical URL must be a valid http or https URL");

const sourceIdsSchema = z.array(objectIdSchema).max(30).default([]);
const tagsSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(20)
  .default([]);

export const createArticleSchema = z
  .object({
    title: z.string().trim().min(5).max(180),
    slug: slugSchema,
    excerpt: z.string().trim().min(20).max(400),
    body: z.string().min(1).max(200_000),
    category: objectIdSchema.optional(),
    tags: tagsSchema,
    sources: sourceIdsSchema,
    seoTitle: z.string().trim().max(70).optional(),
    seoDescription: z.string().trim().max(170).optional(),
    canonicalUrl: canonicalUrlSchema.optional(),
    status: z.enum(["draft", "in_review"]).default("draft"),
  })
  .strict();

export const updateArticleSchema = z
  .object({
    title: z.string().trim().min(5).max(180).optional(),
    slug: slugSchema.optional(),
    excerpt: z.string().trim().min(20).max(400).optional(),
    body: z.string().min(1).max(200_000).optional(),
    category: objectIdSchema.nullable().optional(),
    tags: tagsSchema.optional(),
    sources: sourceIdsSchema.optional(),
    seoTitle: z.string().trim().max(70).optional(),
    seoDescription: z.string().trim().max(170).optional(),
    // An empty string clears a custom canonical URL.
    canonicalUrl: z.union([z.literal(""), canonicalUrlSchema]).optional(),
    // `status` is intentionally not accepted here. Review and publication
    // go through the workflow endpoints (modules/workflow) so they cannot
    // bypass legal approval.
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const listAdminArticlesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
});

export const articleIdSchema = z.object({
  id: objectIdSchema,
});

export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
