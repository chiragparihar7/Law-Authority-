
import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { LegalTerm } from "../../models/LegalTerm.js";
import { CONTENT_TYPES, type WorkflowDoc } from "../workflow/workflow.config.js";
import { editConflict, planContentEdit } from "../workflow/workflow.service.js";
import {
  createLegalTermSchema,
  legalTermListQuerySchema,
  updateLegalTermSchema,
} from "./legal-term.schemas.js";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140)
    .replace(/-+$/g, "");
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  );
}

function sendDuplicateSlug(res: Response): void {
  res.status(409).json({
    error: {
      code: "DUPLICATE_LEGAL_TERM_SLUG",
      message: "A legal term with this slug already exists.",
    },
  });
}

function sendInvalidId(res: Response): void {
  res.status(400).json({
    error: {
      code: "INVALID_LEGAL_TERM_ID",
      message: "The supplied legal term ID is invalid.",
    },
  });
}

export async function listAdminLegalTerms(
  req: Request,
  res: Response,
): Promise<void> {
  const query = legalTermListQuerySchema.parse(req.query);
  const { page, limit, search, language, status } = query;

  const filter: Record<string, unknown> = {};

  if (status) filter.status = status;
  if (language) filter.language = language;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { term: pattern },
      { definition: pattern },
      { slug: pattern },
    ];
  }

  const [items, total] = await Promise.all([
    LegalTerm.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    LegalTerm.countDocuments(filter),
  ]);

  res.status(200).json({
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getAdminLegalTerm(
  req: Request,
  res: Response,
): Promise<void> {
  const id = String(req.params.id ?? "");

  if (!isValidObjectId(id)) {
    sendInvalidId(res);
    return;
  }

  const item = await LegalTerm.findById(id).lean();

  if (!item) {
    res.status(404).json({
      error: {
        code: "LEGAL_TERM_NOT_FOUND",
        message: "Legal term not found.",
      },
    });
    return;
  }

  res.status(200).json({ data: item });
}

export async function createAdminLegalTerm(
  req: Request,
  res: Response,
): Promise<void> {
  const input = createLegalTermSchema.parse(req.body);

  const requestedSlug = input.slug?.trim();
  const slug = requestedSlug || slugify(input.term);

  if (!slug) {
    res.status(400).json({
      error: {
        code: "INVALID_LEGAL_TERM_SLUG",
        message: "Unable to generate a slug from this term. Please enter one.",
      },
    });
    return;
  }

  try {
    const item = await LegalTerm.create({
      term: input.term,
      slug,
      definition: input.definition,
      language: input.language || "en",
      sourceUrl: input.sourceUrl || undefined,
      // New terms are always drafts; publication goes through modules/workflow.
      status: "draft",
    });

    res.status(201).json({ data: item });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      sendDuplicateSlug(res);
      return;
    }

    throw error;
  }
}

export async function updateAdminLegalTerm(
  req: Request,
  res: Response,
): Promise<void> {
  const id = String(req.params.id ?? "");

  if (!isValidObjectId(id)) {
    sendInvalidId(res);
    return;
  }

  const input = updateLegalTermSchema.parse(req.body);
  const update: Record<string, unknown> = { ...input };

  if (typeof input.slug === "string") {
    const requestedSlug = input.slug.trim();
    const slug = requestedSlug || (
      typeof input.term === "string"
        ? slugify(input.term)
        : ""
    );

    if (!slug) {
      res.status(400).json({
        error: {
          code: "INVALID_LEGAL_TERM_SLUG",
          message: "Unable to generate a slug. Please provide a term or slug.",
        },
      });
      return;
    }

    update.slug = slug;
  } else if (typeof input.term === "string") {
    // Keep the existing slug when only the term changes.
    // Supply a slug explicitly if you want to change the URL.
    delete update.slug;
  }

  if (update.sourceUrl === "") {
    update.sourceUrl = undefined;
  }

  if (update.language === "") {
    update.language = "en";
  }

  const existing = await LegalTerm.findById(id).lean();

  if (!existing) {
    res.status(404).json({
      error: {
        code: "LEGAL_TERM_NOT_FOUND",
        message: "Legal term not found.",
      },
    });
    return;
  }

  // Status is never changed by an edit. A legally material change bumps the
  // content version and withdraws any approval; published terms cannot be
  // changed materially (409) until they are unpublished.
  const plan = planContentEdit(
    CONTENT_TYPES.legalTerm,
    existing as unknown as WorkflowDoc,
    update,
  );

  const mongoUpdate: Record<string, unknown> = { $set: { ...update, ...plan.set } };
  if (Object.keys(plan.unset).length > 0) mongoUpdate.$unset = plan.unset;

  try {
    const item = await LegalTerm.findOneAndUpdate(
      { _id: existing._id, ...plan.filter },
      mongoUpdate,
      { new: true, runValidators: true },
    ).lean();

    if (!item) editConflict();

    res.status(200).json({
      data: item,
      meta: {
        materialChange: plan.materialChange,
        approvalWithdrawn: plan.approvalWithdrawn,
      },
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      sendDuplicateSlug(res);
      return;
    }

    throw error;
  }
}

export async function deleteAdminLegalTerm(
  req: Request,
  res: Response,
): Promise<void> {
  const id = String(req.params.id ?? "");

  if (!isValidObjectId(id)) {
    sendInvalidId(res);
    return;
  }

  const item = await LegalTerm.findByIdAndDelete(id).lean();

  if (!item) {
    res.status(404).json({
      error: {
        code: "LEGAL_TERM_NOT_FOUND",
        message: "Legal term not found.",
      },
    });
    return;
  }

  res.status(200).json({
    data: { id: item._id, deleted: true },
  });
}
