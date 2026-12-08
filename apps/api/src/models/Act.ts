import { Schema, model } from "mongoose";
const actSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 240 },
    shortTitle: { type: String, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    actNumber: String,
    year: { type: Number, min: 1800, max: 2200 },
    jurisdiction: {
      type: String,
      enum: ["central", "state", "union_territory"],
      required: true,
    },
    state: String,
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    officialSourceUrl: String,
    enactmentDate: Date,
    effectiveFrom: Date,
    sourceAccessedAt: Date,
    notes: String,
  },
  { timestamps: true },
);
actSchema.index({ title: "text", shortTitle: "text", actNumber: "text" });
export const Act = model("Act", actSchema);
