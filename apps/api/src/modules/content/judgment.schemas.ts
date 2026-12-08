
import { z } from "zod";
import { CONTENT_STATUSES } from "../../models/shared/contentWorkflow.js";

const optionalText = z.string().trim().optional();

const judgmentFields = {
  title: z.string().trim().min(5).max(240),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(260)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),

  court: z.string().trim().min(2).max(200),
  caseNumber: optionalText,
  citation: optionalText,
  neutralCitation: optionalText,

decisionDate: z
  .union([
    z.literal(""),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ])
  .optional(),

  bench: z.array(z.string().trim().min(1)).max(20).optional(),
  summary: z.string().trim().max(3000).optional(),
  judgmentText: z.string().optional(),

  sourceUrl: z.string().trim().url(),
  // `status` is not accepted: new judgments start as drafts and change state
  // only through the legal-review workflow endpoints.
};

export const createJudgmentSchema = z.object(judgmentFields);

export const updateJudgmentSchema = z
  .object(judgmentFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const judgmentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  // Length caps bound the cost of the (escaped) regex search.
  search: z.string().trim().max(100).optional(),
  court: z.string().trim().max(200).optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
});
