
import type { Request, Response } from "express";
import { LegalTerm } from "../../models/LegalTerm.js";
import { legalTermListQuerySchema } from "./legal-term.schemas.js";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listPublicLegalTerms(
  req: Request,
  res: Response,
): Promise<void> {
  const query = legalTermListQuerySchema.parse(req.query);
  const { page, limit, search, language } = query;

  const filter: Record<string, unknown> = {
    status: "published",
  };

  if (language) {
    filter.language = language;
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { term: pattern },
      { definition: pattern },
    ];
  }

  const [items, total] = await Promise.all([
    LegalTerm.find(filter)
      .select("term slug definition language sourceUrl createdAt updatedAt")
      .sort({ term: 1 })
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

export async function getPublicLegalTerm(
  req: Request,
  res: Response,
): Promise<void> {
  const slug = String(req.params.slug ?? "").trim().toLowerCase();

  const item = await LegalTerm.findOne({
    slug,
    status: "published",
  })
    .select("term slug definition language sourceUrl createdAt updatedAt")
    .lean();

  if (!item) {
    res.status(404).json({
      error: {
        code: "LEGAL_TERM_NOT_FOUND",
        message: "The requested legal term was not found.",
      },
    });
    return;
  }

  res.status(200).json({ data: item });
}
