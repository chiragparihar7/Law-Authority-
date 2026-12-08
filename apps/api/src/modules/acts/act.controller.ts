
import type { Request, Response } from "express";
import { Act } from "../../models/Act.js";

function positiveInteger(value: unknown, fallback: number, max: number) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export async function listPublicActs(req: Request, res: Response) {
  const page = positiveInteger(req.query.page, 1, 1_000_000);
  const limit = positiveInteger(req.query.limit, 10, 100);
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  const jurisdiction =
    typeof req.query.jurisdiction === "string"
      ? req.query.jurisdiction
      : "";
  const state =
    typeof req.query.state === "string" ? req.query.state.trim() : "";
  const year =
    typeof req.query.year === "string" ? Number(req.query.year) : undefined;

  const filter: Record<string, unknown> = { status: "published" };

  if (["central", "state", "union_territory"].includes(jurisdiction)) {
    filter.jurisdiction = jurisdiction;
  }

  if (state) {
    filter.state = { $regex: state.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  }

  if (year !== undefined && Number.isInteger(year) && year >= 1800 && year <= 2200) {
    filter.year = year;
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escapedSearch, $options: "i" } },
      { shortTitle: { $regex: escapedSearch, $options: "i" } },
      { actNumber: { $regex: escapedSearch, $options: "i" } },
    ];
  }

  const [acts, total] = await Promise.all([
    Act.find(filter)
      .select("-notes")
      .sort({ year: -1, title: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Act.countDocuments(filter),
  ]);

  return res.json({
    success: true,
    data: acts,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getPublicAct(req: Request, res: Response) {
  const act = await Act.findOne({
    slug: req.params.slug,
    status: "published",
  })
    .select("-notes")
    .lean();

  if (!act) {
    return res.status(404).json({
      success: false,
      error: {
        code: "ACT_NOT_FOUND",
        message: "The requested Act was not found.",
      },
    });
  }

  return res.json({ success: true, data: act });
}
