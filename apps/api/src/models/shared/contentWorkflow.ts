import { Schema } from "mongoose";

/**
 * Editorial / legal-review states shared by every legal content type
 * (Article, Judgment, Act, LegalTerm).
 *
 *   draft -> in_review -> approved -> published
 *              |            ^           |
 *              v            |           v
 *          rejected --(resubmit)    (unpublish)      any -> archived -> draft
 *
 * Status is never set through ordinary create/update payloads; it changes
 * only through the workflow service (modules/workflow), which enforces who
 * may perform each transition.
 */
export const CONTENT_STATUSES = [
  "draft",
  "in_review",
  "approved",
  "rejected",
  "published",
  "archived",
] as const;

export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/** Approval bound to the exact content version/hash the reviewer approved. */
const approvalSchema = new Schema(
  {
    reviewer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reviewRecord: { type: Schema.Types.ObjectId, ref: "ReviewRecord", required: true },
    contentVersion: { type: Number, required: true },
    contentHash: { type: String, required: true },
    approvedAt: { type: Date, required: true },
  },
  { _id: false },
);

/** Most recent reviewer decision (kept so a rejection reason stays visible). */
const lastReviewSchema = new Schema(
  {
    decision: { type: String, enum: ["approved", "rejected"], required: true },
    reviewer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reviewRecord: { type: Schema.Types.ObjectId, ref: "ReviewRecord", required: true },
    reason: { type: String, maxlength: 2000 },
    decidedAt: { type: Date, required: true },
  },
  { _id: false },
);

/**
 * Fields added to each legal content schema. `status` is defined separately
 * so each model keeps its own index options.
 */
export const reviewFields = {
  /** Incremented whenever a legally material field changes. */
  contentVersion: { type: Number, default: 1, min: 1 },
  submittedForReviewBy: { type: Schema.Types.ObjectId, ref: "User" },
  submittedForReviewAt: Date,
  approval: { type: approvalSchema, default: undefined },
  lastReview: { type: lastReviewSchema, default: undefined },
};

export const statusField = {
  type: String,
  enum: CONTENT_STATUSES,
  default: "draft",
  index: true,
};
