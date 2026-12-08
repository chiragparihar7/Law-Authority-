
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Article } from "../models/Article.js";
import { Source } from "../models/Source.js";
import { Category } from "../models/Category.js";
import { User } from "../models/User.js";

async function main() {
  try {
    await connectDatabase();

    // Register referenced models before using populate().
    void Source;
    void Category;
    void User;

    const articles = await Article.find({})
      .select(
        "title slug status publishedAt category sources author reviewedBy reviewedAt createdAt updatedAt",
      )
      .populate("category", "name slug")
      .populate("sources")
      .populate("author", "name email")
      .populate("reviewedBy", "name email")
      .lean();

    const report = articles.map((article) => ({
      _id: String(article._id),
      title: article.title,
      slug: article.slug,
      status: article.status,
      publishedAt: article.publishedAt ?? null,
      category: article.category ?? null,
      sourceCount: Array.isArray(article.sources)
        ? article.sources.length
        : 0,
      sources: article.sources ?? [],
      author: article.author ?? null,
      reviewedBy: article.reviewedBy ?? null,
      reviewedAt: article.reviewedAt ?? null,
      createdAt: article.createdAt ?? null,
      updatedAt: article.updatedAt ?? null,
    }));

    console.log(JSON.stringify(report, null, 2));

    const target = articles.find(
      (article) => article.slug === "anticipatory-bail-india",
    );

    if (!target) {
      console.log("\nAnticipatory bail article not found.");
      return;
    }

    console.log("\n--- Anticipatory Bail Publishing Check ---");
    console.log(`Status: ${target.status}`);
    console.log(`Sources: ${target.sources?.length ?? 0}`);
    console.log(`Published at: ${target.publishedAt ?? "Not set"}`);

    if (
      target.status !== "published" &&
      (!target.sources || target.sources.length === 0)
    ) {
      console.log(
        "Publishing requirement not met: add at least one valid source.",
      );
    } else {
      console.log("The source requirement appears satisfied.");
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Failed to check article status:", error);
  process.exitCode = 1;
});
