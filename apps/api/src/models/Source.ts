import { Schema, model } from "mongoose";
const sourceSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 240 },
    publisher: String,
    url: { type: String, required: true },
    sourceType: {
      type: String,
      enum: ["official", "court", "government", "secondary", "other"],
      default: "official",
    },
    accessedAt: Date,
    reliabilityNotes: String,
  },
  { timestamps: true },
);
export const Source = model("Source", sourceSchema);
