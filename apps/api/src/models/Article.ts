import { Schema, model } from "mongoose";
const articleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    excerpt: { type: String, required: true, maxlength: 400 },
    body: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: "Category" },
    tags: [{ type: String, trim: true, lowercase: true }],
    status: {
      type: String,
      enum: ["draft", "in_review", "approved", "published", "archived"],
      default: "draft",
      index: true,
    },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    sources: [{ type: Schema.Types.ObjectId, ref: "Source" }],
    seoTitle: { type: String, maxlength: 70 },
    seoDescription: { type: String, maxlength: 170 },
    publishedAt: Date,
  },
  { timestamps: true },
);
articleSchema.index({ status: 1, publishedAt: -1 });
articleSchema.index({
  title: "text",
  excerpt: "text",
  body: "text",
  tags: "text",
});
export const Article = model("Article", articleSchema);
