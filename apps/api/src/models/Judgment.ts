
import { Schema, model } from "mongoose";

const judgmentSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    court: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    caseNumber: { type: String, trim: true },
    citation: { type: String, trim: true },
    neutralCitation: { type: String, trim: true },

    decisionDate: {
      type: Date,
      index: true,
    },

    bench: [{ type: String, trim: true }],

    summary: {
      type: String,
      maxlength: 3000,
      trim: true,
    },

    judgmentText: { type: String, default: "" },

    sourceUrl: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

judgmentSchema.index({
  title: "text",
  summary: "text",
  judgmentText: "text",
  citation: "text",
});

export const Judgment = model("Judgment", judgmentSchema);
