import { Schema, model } from "mongoose";
const sectionSchema = new Schema(
  {
    act: {
      type: Schema.Types.ObjectId,
      ref: "Act",
      required: true,
      index: true,
    },
    sectionNumber: { type: String, required: true, trim: true },
    heading: { type: String, required: true, maxlength: 240 },
    text: { type: String, required: true },
    notes: String,
    sourceUrl: String,
    effectiveFrom: Date,
    effectiveTo: Date,
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
  },
  { timestamps: true },
);
sectionSchema.index({ act: 1, sectionNumber: 1 }, { unique: true });
sectionSchema.index({ heading: "text", text: "text" });
export const Section = model("Section", sectionSchema);
