import { Schema, model } from "mongoose";
import { reviewFields, statusField } from "./shared/contentWorkflow.js";
const legalTermSchema = new Schema(
  {
    term: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    definition: { type: String, required: true, maxlength: 5000 },
    language: { type: String, default: "en" },
    sourceUrl: String,
    status: statusField,
    ...reviewFields,
  },
  { timestamps: true },
);
legalTermSchema.index({ term: "text", definition: "text" });
export const LegalTerm = model("LegalTerm", legalTermSchema);
