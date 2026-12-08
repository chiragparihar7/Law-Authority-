import { Schema, model } from "mongoose";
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
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
  },
  { timestamps: true },
);
legalTermSchema.index({ term: "text", definition: "text" });
export const LegalTerm = model("LegalTerm", legalTermSchema);
