
import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Judgment } from "../../models/Judgment.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

import {
  createJudgmentSchema,
  updateJudgmentSchema,
  judgmentListQuerySchema,
} from "./judgment.schemas.js";

// ---------------------------------------------
// Helpers
// ---------------------------------------------

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeJudgmentInput(
  data: Record<string, unknown>,
): Record<string, unknown> {
  const result = { ...data };
  const value = result.decisionDate;

  if (typeof value === "string") {
    if (value.trim() === "") {
      delete result.decisionDate;
    } else {
      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid decision date");
      }

      result.decisionDate = date;
    }
  }

  return result;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function isInvalidDateError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message === "Invalid decision date"
  );
}

// ---------------------------------------------
// Public: List published judgments
// ---------------------------------------------

export const listPublicJudgments = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = judgmentListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.flatten(),
      });
    }

    const { page, limit, search, court } = parsed.data;

    const filter: Record<string, unknown> = {
      status: "published",
    };

    if (court) {
      filter.court = {
        $regex: court,
        $options: "i",
      };
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { summary: { $regex: search, $options: "i" } },
        { citation: { $regex: search, $options: "i" } },
        { caseNumber: { $regex: search, $options: "i" } },
        { court: { $regex: search, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      Judgment.find(filter)
        .select("-judgmentText -reviewedBy")
        .sort({ decisionDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Judgment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  },
);

// ---------------------------------------------
// Public: Get published judgment by slug
// ---------------------------------------------

export const getPublicJudgment = asyncHandler(
  async (req: Request, res: Response) => {
    const judgment = await Judgment.findOne({
      slug: req.params.slug,
      status: "published",
    })
      .select("-reviewedBy")
      .lean();

    if (!judgment) {
      return res.status(404).json({
        success: false,
        message: "Judgment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: judgment,
    });
  },
);

// ---------------------------------------------
// Admin: List judgments
// ---------------------------------------------

export const listAdminJudgments = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = judgmentListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.flatten(),
      });
    }

    const { page, limit, search, court, status } = parsed.data;

    const filter: Record<string, unknown> = {};

    if (status) {
      filter.status = status;
    }

    if (court) {
      filter.court = {
        $regex: court,
        $options: "i",
      };
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { summary: { $regex: search, $options: "i" } },
        { citation: { $regex: search, $options: "i" } },
        { caseNumber: { $regex: search, $options: "i" } },
        { court: { $regex: search, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      Judgment.find(filter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Judgment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  },
);

// ---------------------------------------------
// Admin: Get judgment by MongoDB ID
// ---------------------------------------------

export const getAdminJudgment = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid judgment ID",
      });
    }

    const judgment = await Judgment.findById(id).lean();

    if (!judgment) {
      return res.status(404).json({
        success: false,
        message: "Judgment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: judgment,
    });
  },
);

// ---------------------------------------------
// Admin: Create judgment
// ---------------------------------------------

export const createJudgment = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = createJudgmentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    let input: Record<string, unknown>;

    try {
      input = normalizeJudgmentInput(
        parsed.data as Record<string, unknown>,
      );
    } catch (error) {
      if (isInvalidDateError(error)) {
        return res.status(400).json({
          success: false,
          message: "Invalid decision date",
        });
      }

      throw error;
    }

    const suppliedSlug =
      typeof input.slug === "string" ? input.slug.trim() : "";

    input.slug = suppliedSlug
      ? slugify(suppliedSlug)
      : slugify(String(input.title ?? ""));

    if (!input.slug) {
      return res.status(400).json({
        success: false,
        message: "A valid title or slug is required",
      });
    }

    try {
      const judgment = await Judgment.create(input);

      return res.status(201).json({
        success: true,
        message: "Judgment created successfully",
        data: judgment,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return res.status(409).json({
          success: false,
          message: "A judgment with this slug already exists",
        });
      }

      throw error;
    }
  },
);

// ---------------------------------------------
// Admin: Update judgment
// ---------------------------------------------

export const updateJudgment = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid judgment ID",
      });
    }

    const parsed = updateJudgmentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    let input: Record<string, unknown>;

    try {
      input = normalizeJudgmentInput(
        parsed.data as Record<string, unknown>,
      );
    } catch (error) {
      if (isInvalidDateError(error)) {
        return res.status(400).json({
          success: false,
          message: "Invalid decision date",
        });
      }

      throw error;
    }

    if (typeof input.slug === "string") {
      input.slug = slugify(input.slug);

      if (!input.slug) {
        return res.status(400).json({
          success: false,
          message: "A valid slug is required",
        });
      }
    }

    try {
      const judgment = await Judgment.findByIdAndUpdate(
        id,
        { $set: input },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!judgment) {
        return res.status(404).json({
          success: false,
          message: "Judgment not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Judgment updated successfully",
        data: judgment,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return res.status(409).json({
          success: false,
          message: "A judgment with this slug already exists",
        });
      }

      throw error;
    }
  },
);

// ---------------------------------------------
// Admin: Delete judgment
// ---------------------------------------------

export const deleteJudgment = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid judgment ID",
      });
    }

    const judgment = await Judgment.findByIdAndDelete(id);

    if (!judgment) {
      return res.status(404).json({
        success: false,
        message: "Judgment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Judgment deleted successfully",
    });
  },
);
