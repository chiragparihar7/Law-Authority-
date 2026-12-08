
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Article } from "../models/Article.js";
import { Source } from "../models/Source.js";

async function main() {
  try {
    await connectDatabase();

    // Register the Source model before using it.
    void Source;

    const article = await Article.findOne({
      slug: "anticipatory-bail-india",
    });

    if (!article) {
      throw new Error("Anticipatory bail article not found.");
    }

    // Reuse an existing matching source if one is already present.
    let source = await Source.findOne({
      url: "https://www.indiacode.nic.in/",
      title: "Bharatiya Nagarik Suraksha Sanhita, 2023",
    });

    if (!source) {
      source = await Source.create({
        title: "Bharatiya Nagarik Suraksha Sanhita, 2023",
        publisher: "Government of India — India Code",
        url: "https://www.indiacode.nic.in/",
        sourceType: "government",
        accessedAt: new Date(),
        reliabilityNotes:
          "Official government legislation portal. Verify the exact Act text and Section 482 before publication.",
      });
    }

    const alreadyLinked = article.sources.some(
      (id) => id.toString() === source._id.toString(),
    );

    if (!alreadyLinked) {
      article.sources.push(source._id);
      await article.save();
    }

    console.log("Source linked successfully.");
    console.log({
      article: article.title,
      sourceTitle: source.title,
      sourceId: source._id.toString(),
      sourceCount: article.sources.length,
      status: article.status,
    });
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Failed to link source:", error);
  process.exitCode = 1;
});
