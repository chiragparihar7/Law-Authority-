import { Schema, model } from "mongoose";

/**
 * Append-only record of a legal reviewer's decision on one specific version
 * of a piece of content (blueprint §06, §08 "ReviewRecord").
 *
 * The snapshot stores the legally material fields exactly as reviewed, so
 * the decision stays traceable even after the content is edited later.
 * Records are never updated or deleted by the application.
 */
export const REVIEWABLE_CONTENT_TYPES = [
  "article",
  "judgment",
  "act",
  "legalTerm",
] as const;

export type ReviewableContentType = (typeof REVIEWABLE_CONTENT_TYPES)[number];

const reviewRecordSchema = new Schema(
  {
    contentType: {
      type: String,
      enum: REVIEWABLE_CONTENT_TYPES,
      required: true,
    },
    contentId: { type: Schema.Types.ObjectId, required: true },
    decision: { type: String, enum: ["approved", "rejected"], required: true },
    reviewer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    contentVersion: { type: Number, required: true },
    contentHash: { type: String, required: true },
    snapshot: { type: Schema.Types.Mixed, required: true },
    reason: { type: String, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

reviewRecordSchema.index({ contentType: 1, contentId: 1, createdAt: -1 });

const forbidMutation = function () {
  throw new Error("ReviewRecord is append-only and cannot be modified or deleted.");
};

reviewRecordSchema.pre(
  [
    "updateOne",
    "updateMany",
    "findOneAndUpdate",
    "replaceOne",
    "findOneAndReplace",
    "deleteOne",
    "deleteMany",
    "findOneAndDelete",
  ],
  forbidMutation,
);

export const ReviewRecord = model("ReviewRecord", reviewRecordSchema);
