
import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Act } from "../../models/Act.js";
import { CONTENT_STATUSES } from "../../models/shared/contentWorkflow.js";
import { CONTENT_TYPES, type WorkflowDoc } from "../workflow/workflow.config.js";
import { editConflict, planContentEdit } from "../workflow/workflow.service.js";

function positiveInteger(
  value: unknown,
  fallback: number,
  max: number,
): number {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return Math.min(parsed, max);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidId(id: string): boolean {
  return mongoose.isValidObjectId(id);
}

function normalizePayload(
  body: Record<string, unknown>,
): Record<string, unknown> {
  const payload = { ...body };

  const optionalTextFields = [
    "shortTitle",
    "actNumber",
    "state",
    "officialSourceUrl",
    "notes",
  ];

  for (const key of optionalTextFields) {
    if (payload[key] === "") {
      payload[key] = undefined;
    }
  }

  const dateFields = [
    "enactmentDate",
    "effectiveFrom",
    "sourceAccessedAt",
  ];

  for (const key of dateFields) {
    if (payload[key] === "") {
      payload[key] = undefined;
    } else if (typeof payload[key] === "string") {
      payload[key] = new Date(payload[key]);
    }
  }

  return payload;
}

function handleDuplicateSlug(
  error: unknown,
  res: Response,
): boolean {
  if (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  ) {
    res.status(409).json({
      success: false,
      error: {
        code: "DUPLICATE_SLUG",
        message: "An Act with this slug already exists.",
      },
    });

    return true;
  }

  return false;
}

/**
 * GET /api/v1/admin/acts
 * List Acts with pagination, search, status and jurisdiction filters.
 */
export async function listAdminActs(req: Request, res: Response) {
  const page = positiveInteger(req.query.page, 1, 1_000_000);
  const limit = positiveInteger(req.query.limit, 20, 100);

  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim()
      : "";

  const status =
    typeof req.query.status === "string"
      ? req.query.status
      : "";

  const jurisdiction =
    typeof req.query.jurisdiction === "string"
      ? req.query.jurisdiction
      : "";

  const filter: Record<string, unknown> = {};

  if ((CONTENT_STATUSES as readonly string[]).includes(status)) {
    filter.status = status;
  }

  if (
    ["central", "state", "union_territory"].includes(jurisdiction)
  ) {
    filter.jurisdiction = jurisdiction;
  }

  if (search) {
    const regex = {
      $regex: escapeRegex(search),
      $options: "i",
    };

    filter.$or = [
      { title: regex },
      { shortTitle: regex },
      { actNumber: regex },
      { slug: regex },
    ];
  }

  const [acts, total] = await Promise.all([
    Act.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Act.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return res.status(200).json({
    success: true,
    data: {
      items: acts,
      page,
      limit,
      total,
      totalPages,
    },
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  });
}

/**
 * GET /api/v1/admin/acts/:id
 * Retrieve any Act, including drafts and archived records.
 */
export async function getAdminAct(req: Request, res: Response) {
  const id = req.params.id;

  if (typeof id !== "string" || !isValidId(id)) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_ID",
        message: "Invalid Act ID.",
      },
    });
  }

  const act = await Act.findById(id).lean();

  if (!act) {
    return res.status(404).json({
      success: false,
      error: {
        code: "ACT_NOT_FOUND",
        message: "Act not found.",
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: act,
  });
}

/**
 * POST /api/v1/admin/acts
 * Create an Act.
 */
export async function createAdminAct(req: Request, res: Response) {
  try {
    const payload = normalizePayload(req.body);
    const act = await Act.create(payload);

    return res.status(201).json({
      success: true,
      data: act,
      message: "Act created successfully.",
    });
  } catch (error) {
    if (handleDuplicateSlug(error, res)) {
      return;
    }

    throw error;
  }
}

/**
 * PATCH /api/v1/admin/acts/:id
 * Update an existing Act.
 */
export async function updateAdminAct(req: Request, res: Response) {
  const id = req.params.id;

  if (typeof id !== "string" || !isValidId(id)) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_ID",
        message: "Invalid Act ID.",
      },
    });
  }

  const existing = await Act.findById(id).lean();

  if (!existing) {
    return res.status(404).json({
      success: false,
      error: {
        code: "ACT_NOT_FOUND",
        message: "Act not found.",
      },
    });
  }

  try {
    const payload = normalizePayload(req.body);

    // Status is never changed by an edit. A legally material change bumps
    // the content version and withdraws any approval; published Acts cannot
    // be changed materially (409) until they are unpublished.
    const plan = planContentEdit(
      CONTENT_TYPES.act,
      existing as unknown as WorkflowDoc,
      payload,
    );

    const update: Record<string, unknown> = { $set: { ...payload, ...plan.set } };
    if (Object.keys(plan.unset).length > 0) update.$unset = plan.unset;

    const act = await Act.findOneAndUpdate(
      { _id: existing._id, ...plan.filter },
      update,
      { new: true, runValidators: true },
    );

    if (!act) editConflict();

    return res.status(200).json({
      success: true,
      data: act,
      message: plan.approvalWithdrawn
        ? "Act updated. The legal approval was withdrawn because legal content changed; submit it for review again."
        : "Act updated successfully.",
      meta: {
        materialChange: plan.materialChange,
        approvalWithdrawn: plan.approvalWithdrawn,
      },
    });
  } catch (error) {
    if (handleDuplicateSlug(error, res)) {
      return;
    }

    throw error;
  }
}

/**
 * DELETE /api/v1/admin/acts/:id
 * Permanently delete an Act.
 */
export async function deleteAdminAct(req: Request, res: Response) {
  const id = req.params.id;

  if (typeof id !== "string" || !isValidId(id)) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_ID",
        message: "Invalid Act ID.",
      },
    });
  }

  const act = await Act.findByIdAndDelete(id);

  if (!act) {
    return res.status(404).json({
      success: false,
      error: {
        code: "ACT_NOT_FOUND",
        message: "Act not found.",
      },
    });
  }

  return res.status(200).json({
    success: true,
    message: "Act deleted successfully.",
  });
}
