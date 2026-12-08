
import { z } from "zod";

const optionalText = z.string().trim().optional();

const optionalUrl = z
  .string()
  .trim()
  .url("Enter a valid official source URL")
  .optional()
  .or(z.literal(""));

const optionalDate = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine(
    (value) =>
      !value ||
      (/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value) &&
        !Number.isNaN(Date.parse(value))),
    "Enter a valid date",
  );

const actFields = {
  title: z.string().trim().min(1).max(240),
  shortTitle: z.string().trim().max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(260)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers, and hyphens in the slug",
    ),
  actNumber: optionalText,
  year: z.coerce.number().int().min(1800).max(2200).optional(),
  jurisdiction: z.enum(["central", "state", "union_territory"]),
  state: optionalText,
  // `status` is not accepted: Acts start as drafts and change state only
  // through the legal-review workflow endpoints.
  officialSourceUrl: optionalUrl,
  enactmentDate: optionalDate,
  effectiveFrom: optionalDate,
  sourceAccessedAt: optionalDate,
  notes: z.string().trim().optional(),
};

export const createActSchema = z.object(actFields);

export const updateActSchema = z
  .object({
    title: actFields.title.optional(),
    shortTitle: actFields.shortTitle,
    slug: actFields.slug.optional(),
    actNumber: actFields.actNumber,
    year: actFields.year,
    jurisdiction: actFields.jurisdiction.optional(),
    state: actFields.state,
    officialSourceUrl: actFields.officialSourceUrl,
    enactmentDate: actFields.enactmentDate,
    effectiveFrom: actFields.effectiveFrom,
    sourceAccessedAt: actFields.sourceAccessedAt,
    notes: actFields.notes,
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateActInput = z.infer<typeof createActSchema>;
export type UpdateActInput = z.infer<typeof updateActSchema>;
