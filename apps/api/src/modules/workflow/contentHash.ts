import { createHash } from "node:crypto";
import type { ContentTypeConfig } from "./workflow.config.js";

function normaliseScalar(value: unknown, isDate: boolean): unknown {
  if (value === undefined || value === null || value === "") return null;

  if (isDate) {
    const date = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
  }

  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  // ObjectId and similar values serialise to a stable string.
  return String(value);
}

/**
 * Canonical representation of the legally material fields of a document.
 * Values supplied by a request (strings, ISO dates, ID strings) and values
 * loaded from MongoDB (Date, ObjectId) normalise to the same output.
 */
export function materialSnapshot(
  config: ContentTypeConfig,
  values: Record<string, unknown>,
): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {};

  for (const field of config.materialFields) {
    const isDate = config.dateFields?.includes(field) ?? false;
    const raw = values[field];

    if (Array.isArray(raw)) {
      const items = raw.map((item) => normaliseScalar(item, isDate));
      snapshot[field] = config.unorderedFields?.includes(field)
        ? [...items].map(String).sort()
        : items;
      if ((snapshot[field] as unknown[]).length === 0) snapshot[field] = null;
    } else {
      snapshot[field] = normaliseScalar(raw, isDate);
    }
  }

  return snapshot;
}

/** SHA-256 of the material snapshot; binds an approval to exact content. */
export function computeContentHash(
  config: ContentTypeConfig,
  values: Record<string, unknown>,
): string {
  const snapshot = materialSnapshot(config, values);
  return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
}
