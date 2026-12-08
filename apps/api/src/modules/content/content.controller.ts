
import type { Request, Response } from "express";
import { Article } from "../../models/Article.js";
import { Category } from "../../models/Category.js";
import { Act } from "../../models/Act.js";
import { Judgment } from "../../models/Judgment.js";
import { LegalTerm } from "../../models/LegalTerm.js";
import { HttpError } from "../../utils/httpError.js";

function pagination(req: Request) {
  const page = Math.max(
    1,
    Math.min(100000, Number(req.query.page) || 1),
  );

  const limit = Math.max(
    1,
    Math.min(50, Number(req.query.limit) || 10),
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}


export async function listArticles(req: Request, res: Response) {
  const { page, limit, skip } = pagination(req);
  const filter = { status: "published" };

  const [items, total] = await Promise.all([
    Article.find(filter)
      .select(
        "title slug excerpt tags publishedAt createdAt category",
      )
      .populate("category", "name slug")
      .sort({ publishedAt: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Article.countDocuments(filter),
  ]);

  // Older published articles may not have publishedAt set.
  // createdAt is a display fallback, not proof of the actual
  // publication date.
  const articles = items.map((article) => ({
    ...article,
    publishedAt: article.publishedAt ?? article.createdAt ?? null,
  }));

  res.json({
    data: articles,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

export async function getArticle(req: Request, res: Response) {
  const item = await Article.findOne({
    slug: req.params.slug,
    status: "published",
  })
    .select("+title +slug +excerpt +body +tags +publishedAt +createdAt +category +seoTitle +seoDescription +canonicalUrl +sources")
    .populate("category", "name slug")
    .populate("sources", "title url sourceUrl")
    .lean();

  if (!item) {
    throw new HttpError(
      404,
      "ARTICLE_NOT_FOUND",
      "Article not found",
    );
  }

  res.json({
    data: {
      ...item,
      publishedAt: item.publishedAt ?? item.createdAt ?? null,
    },
  });
}


export async function listCategories(_req: Request, res: Response) {
  res.json({
    data: await Category.find({})
      .select("name slug description type")
      .sort({ name: 1 })
      .lean(),
  });
}

export async function listActs(req: Request, res: Response) {
  const { page, limit, skip } = pagination(req);
  const filter = { status: "published" };

  const [items, total] = await Promise.all([
    Act.find(filter)
      .sort({ year: -1, title: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Act.countDocuments(filter),
  ]);

  res.json({
    data: items,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

export async function listJudgments(req: Request, res: Response) {
  const { page, limit, skip } = pagination(req);
  const filter = { status: "published" };

  const [items, total] = await Promise.all([
    Judgment.find(filter)
      .select("-judgmentText")
      .sort({ decisionDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Judgment.countDocuments(filter),
  ]);

  res.json({
    data: items,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}

export async function listTerms(req: Request, res: Response) {
  const { page, limit, skip } = pagination(req);
  const filter = { status: "published" };

  const [items, total] = await Promise.all([
    LegalTerm.find(filter)
      .sort({ term: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    LegalTerm.countDocuments(filter),
  ]);

  res.json({
    data: items,
    meta: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
}
