import { Schema, model } from "mongoose";
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: { type: String, maxlength: 500, default: "" },
    type: {
      type: String,
      enum: ["article", "act", "judgment", "term"],
      default: "article",
    },
  },
  { timestamps: true },
);
export const Category = model("Category", categorySchema);
