/**
 * One-off data correction (approved in the Phase 1 work package):
 * unpublish fictional / placeholder records that were publicly visible.
 *
 * - Records are NOT deleted; they are preserved for audit.
 * - Only `status` is changed (published -> draft). No other field is touched.
 * - Each target is matched by BOTH _id and slug, and only while published,
 *   so the script cannot affect any other record and is safe to re-run.
 *
 * Usage (from apps/api):
 *   npx tsx src/scripts/unpublish-test-content.ts           # dry run
 *   npx tsx src/scripts/unpublish-test-content.ts --apply   # make changes
 */
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Article } from "../models/Article.js";
import { Judgment } from "../models/Judgment.js";

const targets = [
  {
    model: Judgment,
    label: "Judgment",
    id: "6adb0c04566938cd023d10a8",
    slug: "sharma-enterprises-v-state-of-gujarat",
    reason: 'Self-described "fictional test judgment"; court field reads "(fictional test entry)".',
  },
  {
    model: Article,
    label: "Article",
    id: "6ad1f82b83d3aad19ead2a72",
    slug: "understanding-property-registration-gujarat",
    reason: 'Excerpt describes it as a "sample article"; body is unconverted Markdown placeholder text.',
  },
] as const;

async function main() {
  const apply = process.argv.includes("--apply");
  await connectDatabase();

  try {
    for (const target of targets) {
      const filter = { _id: target.id, slug: target.slug };
      const model = target.model as unknown as mongoose.Model<{ status: string }>;
      const current = await model.findOne(filter).select("status").lean();

      if (!current) {
        console.log(`[skip] ${target.label} ${target.slug}: not found`);
        continue;
      }

      if (current.status !== "published") {
        console.log(`[skip] ${target.label} ${target.slug}: already ${current.status}`);
        continue;
      }

      if (!apply) {
        console.log(`[dry-run] would unpublish ${target.label} ${target.slug} (${target.reason})`);
        continue;
      }

      const result = await model.updateOne(
        { ...filter, status: "published" },
        { $set: { status: "draft" } },
      );

      console.log(
        `[done] ${target.label} ${target.slug}: published -> draft ` +
          `(modified ${result.modifiedCount}) at ${new Date().toISOString()}. Reason: ${target.reason}`,
      );
    }

    if (!apply) console.log("\nDry run only. Re-run with --apply to make these changes.");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Failed to unpublish test content:", error);
  process.exitCode = 1;
});
