import type { Model } from "mongoose";
import { Act } from "../../models/Act.js";
import { Article } from "../../models/Article.js";
import { Judgment } from "../../models/Judgment.js";
import { LegalTerm } from "../../models/LegalTerm.js";
import type { ReviewableContentType } from "../../models/ReviewRecord.js";

export type WorkflowDoc = Record<string, unknown> & {
  _id: unknown;
  status?: string;
  contentVersion?: number;
};

export interface ContentTypeConfig {
  type: ReviewableContentType;
  label: string;
  // The four models have different document shapes; the workflow only
  // touches the shared review fields declared in models/shared.
  model: Model<any>;
  /**
   * Fields whose change is legally material. A change to any of them
   * increments `contentVersion` and invalidates an existing approval.
   * Presentation fields (slug, SEO, tags, category, canonical URL) are
   * deliberately excluded.
   */
  materialFields: readonly string[];
  /** Material fields holding dates, normalised before hashing. */
  dateFields?: readonly string[];
  /** Material array fields whose order is not meaningful (e.g. source IDs). */
  unorderedFields?: readonly string[];
  /** Has an `author` field used for author ownership checks. */
  hasAuthor?: boolean;
  /**
   * Extra checks before publication. Return an error message to block.
   */
  publishRequirements?: (doc: WorkflowDoc) => string | null;
}

export const CONTENT_TYPES: Record<ReviewableContentType, ContentTypeConfig> = {
  article: {
    type: "article",
    label: "Article",
    model: Article,
    materialFields: ["title", "excerpt", "body", "sources"],
    unorderedFields: ["sources"],
    hasAuthor: true,
    publishRequirements: (doc) =>
      Array.isArray(doc.sources) && doc.sources.length > 0
        ? null
        : "Add at least one source before publishing.",
  },
  judgment: {
    type: "judgment",
    label: "Judgment",
    model: Judgment,
    materialFields: [
      "title",
      "court",
      "caseNumber",
      "citation",
      "neutralCitation",
      "decisionDate",
      "bench",
      "summary",
      "judgmentText",
      "sourceUrl",
    ],
    dateFields: ["decisionDate"],
    publishRequirements: (doc) =>
      doc.sourceUrl ? null : "An official source URL is required before publishing.",
  },
  act: {
    type: "act",
    label: "Act",
    model: Act,
    materialFields: [
      "title",
      "shortTitle",
      "actNumber",
      "year",
      "jurisdiction",
      "state",
      "officialSourceUrl",
      "enactmentDate",
      "effectiveFrom",
    ],
    dateFields: ["enactmentDate", "effectiveFrom"],
    publishRequirements: (doc) =>
      doc.officialSourceUrl
        ? null
        : "An official source URL is required before publishing an Act.",
  },
  legalTerm: {
    type: "legalTerm",
    label: "Legal term",
    model: LegalTerm,
    materialFields: ["term", "definition", "language", "sourceUrl"],
  },
};
