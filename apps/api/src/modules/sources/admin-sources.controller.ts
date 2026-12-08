import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Article } from "../../models/Article.js";
import { Source } from "../../models/Source.js";
import { HttpError } from "../../utils/httpError.js";
import { containsInsensitive } from "../../utils/regex.js";
import {
  listSourcesSchema,
  type CreateSourceInput,
  type UpdateSourceInput,
} from "./source.schemas.js";

/**
 * Fields that identify what a source *is*. Changing them on a source cited
 * by approved or published articles would silently change reviewed legal
 * content, so that is refused: create a new source instead.
 */
const IDENTITY_FIELDS = ["title", "url", "sourceType"] as const;

const LOCKING_STATUSES = ["approved", "published"];

function parseId(id: unknown): string {
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
    throw new HttpError(400, "INVALID_ID", "Invalid source ID");
  }
  return id;
}

/** GET /api/v1/admin/sources */
export async function listSources(req: Request, res: Response) {
  const parsed = listSourcesSchema.safeParse(req.query);
  if (!parsed.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Invalid query", parsed.error.flatten());
  }

  const { page, limit, search, sourceType } = parsed.data;
  const filter: Record<string, unknown> = {};
  if (sourceType) filter.sourceType = sourceType;
  if (search) {
    filter.$or = [
      { title: containsInsensitive(search) },
      { publisher: containsInsensitive(search) },
      { url: containsInsensitive(search) },
    ];
  }

  const [items, total] = await Promise.all([
    Source.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Source.countDocuments(filter),
  ]);

  res.json({
    data: items,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

/** GET /api/v1/admin/sources/:id */
export async function getSource(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const source = await Source.findById(id).lean();
  if (!source) throw new HttpError(404, "SOURCE_NOT_FOUND", "Source not found");

  const usage = await Article.aggregate<{ _id: string; count: number }>([
    { $match: { sources: new mongoose.Types.ObjectId(id) } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  res.json({
    data: source,
    meta: {
      articleUsage: Object.fromEntries(usage.map((row) => [row._id, row.count])),
    },
  });
}

/** POST /api/v1/admin/sources */
export async function createSource(req: Request, res: Response) {
  const input = req.body as CreateSourceInput;
  const source = await Source.create(input);
  res.status(201).json({ data: source });
}

/** PATCH /api/v1/admin/sources/:id */
export async function updateSource(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const input = req.body as UpdateSourceInput;

  const existing = await Source.findById(id).lean();
  if (!existing) throw new HttpError(404, "SOURCE_NOT_FOUND", "Source not found");

  const set: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (value === "") unset[key] = 1;
    else set[key] = value;
  }

  const identityChanged = IDENTITY_FIELDS.some(
    (field) => field in set && String(set[field]) !== String(existing[field] ?? ""),
  );

  if (identityChanged) {
    const lockedBy = await Article.countDocuments({
      sources: existing._id,
      status: { $in: LOCKING_STATUSES },
    });

    if (lockedBy > 0) {
      throw new HttpError(
        409,
        "SOURCE_IN_USE",
        `This source is cited by ${lockedBy} approved or published article(s). Its title, URL and type cannot be changed; create a new source instead.`,
      );
    }
  }

  const update: Record<string, unknown> = {};
  if (Object.keys(set).length) update.$set = set;
  if (Object.keys(unset).length) update.$unset = unset;

  const source = await Source.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
  }).lean();

  res.json({ data: source });
}
