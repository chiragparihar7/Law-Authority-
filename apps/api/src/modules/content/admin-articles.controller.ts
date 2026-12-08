
import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import { Article } from "../../models/Article.js";
import { Category } from "../../models/Category.js";
import { Source } from "../../models/Source.js";
import { User } from "../../models/User.js";
import { HttpError } from "../../utils/httpError.js";
import {
  articleIdSchema,
  createArticleSchema,
  listAdminArticlesSchema,
  updateArticleSchema,
} from "./article.schemas.js";
import { sanitizeArticleHtml } from "./sanitizeArticleHtml.js";

function requireAuth(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, "UNAUTHENTICATED", "Authentication required");
  }
  return req.auth;
}

function isPrivileged(role: string) {
  return ["admin", "editor"].includes(role);
}

async function getActiveUser(id: string) {
  const user = await User.findById(id).select("status role").lean();

  if (!user || user.status !== "active") {
    throw new HttpError(403, "ACCOUNT_INACTIVE", "Active account required");
  }

  return user;
}

async function validateReferences(
  categoryId?: string | null,
  sourceIds: string[] = [],
) {
  if (categoryId) {
    const category = await Category.findOne({
      _id: categoryId,
      type: "article",
    }).lean();

    if (!category) {
      throw new HttpError(
        400,
        "INVALID_CATEGORY",
        "Article category not found",
      );
    }
  }

  if (sourceIds.length) {
    const uniqueIds = [...new Set(sourceIds)];

    if (uniqueIds.length !== sourceIds.length) {
      throw new HttpError(
        400,
        "DUPLICATE_SOURCES",
        "Source IDs must be unique",
      );
    }

    const count = await Source.countDocuments({
      _id: { $in: uniqueIds },
    });

    if (count !== uniqueIds.length) {
      throw new HttpError(
        400,
        "INVALID_SOURCES",
        "One or more sources were not found",
      );
    }
  }
}

function handleDuplicateSlug(error: unknown): never {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    throw new HttpError(
      409,
      "SLUG_ALREADY_EXISTS",
      "An article with this slug already exists",
    );
  }

  throw error;
}


export async function listAdminArticles(req: Request, res: Response) {
  const auth = requireAuth(req);
  const query = listAdminArticlesSchema.parse(req.query);
  const activeUser = await getActiveUser(auth.sub);

  const filter: Record<string, unknown> = {};

  if (query.status) filter.status = query.status;

  if (!isPrivileged(activeUser.role) && activeUser.role === "author") {
    filter.author = new Types.ObjectId(auth.sub);
  }

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");

    filter.$or = [
      { title: regex },
      { excerpt: regex },
      { tags: regex },
      { slug: regex },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    Article.find(filter)
      .select("-body")
      .populate("author", "name email")
      .populate("category", "name slug")
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),

    Article.countDocuments(filter),
  ]);

  // TEMPORARY DEBUG LOG
  console.log("ADMIN ARTICLES:", {
    database: Article.db.name,
    collection: Article.collection.name,
    filter,
    total,
    articles: items.map((article) => ({
      title: article.title,
      slug: article.slug,
      status: article.status,
    })),
  });

  res.json({
    data: items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  });
}


export async function getAdminArticle(req: Request, res: Response) {
  const auth = requireAuth(req);
  const { id } = articleIdSchema.parse(req.params);
  const activeUser = await getActiveUser(auth.sub);

  const article = await Article.findById(id)
    .populate("author", "name email")
    .populate("category", "name slug")
    .populate("sources")
    .lean();

  if (!article) {
    throw new HttpError(404, "ARTICLE_NOT_FOUND", "Article not found");
  }

  if (
    !isPrivileged(activeUser.role) &&
    article.author._id.toString() !== auth.sub
  ) {
    throw new HttpError(403, "FORBIDDEN", "You cannot access this article");
  }

  res.json({ data: article });
}

export async function createAdminArticle(req: Request, res: Response) {
  const auth = requireAuth(req);
  const input = createArticleSchema.parse(req.body);
  const activeUser = await getActiveUser(auth.sub);

  if (!["author", "editor", "admin"].includes(activeUser.role)) {
    throw new HttpError(
      403,
      "FORBIDDEN",
      "You cannot create articles",
    );
  }

  await validateReferences(input.category, input.sources);

  try {
    const article = await Article.create({
      ...input,
      body: sanitizeArticleHtml(input.body),
      category: input.category
        ? new Types.ObjectId(input.category)
        : undefined,
      sources: input.sources.map((id) => new Types.ObjectId(id)),
      tags: [...new Set(input.tags.map((tag) => tag.toLowerCase()))],
      author: new Types.ObjectId(auth.sub),
      status: input.status,
    });

    res.status(201).json({ data: article });
  } catch (error) {
    handleDuplicateSlug(error);
  }
}

export async function updateAdminArticle(req: Request, res: Response) {
  const auth = requireAuth(req);
  const { id } = articleIdSchema.parse(req.params);
  const input = updateArticleSchema.parse(req.body);
  const activeUser = await getActiveUser(auth.sub);

  const article = await Article.findById(id);

  if (!article) {
    throw new HttpError(404, "ARTICLE_NOT_FOUND", "Article not found");
  }

  const privileged = isPrivileged(activeUser.role);
  const ownsArticle = article.author.toString() === auth.sub;

  if (!privileged && !(activeUser.role === "author" && ownsArticle)) {
    throw new HttpError(403, "FORBIDDEN", "You cannot edit this article");
  }

  if (
    !privileged &&
    (article.status === "published" || article.status === "archived")
  ) {
    throw new HttpError(
      403,
      "ARTICLE_LOCKED",
      "Authors cannot edit published or archived articles",
    );
  }

  if (
    !privileged &&
    input.status &&
    !["draft", "in_review"].includes(input.status)
  ) {
    throw new HttpError(
      403,
      "FORBIDDEN",
      "Authors cannot approve or publish articles",
    );
  }

  await validateReferences(
    input.category === undefined
      ? article.category?.toString()
      : input.category,
    input.sources ?? article.sources.map((id) => id.toString()),
  );

  if (input.status === "published" && !privileged) {
    throw new HttpError(
      403,
      "FORBIDDEN",
      "Only editors and admins can publish articles",
    );
  }

  if (input.status === "published") {
    if (!input.sources?.length && article.sources.length === 0) {
      throw new HttpError(
        400,
        "SOURCES_REQUIRED",
        "Add at least one source before publishing",
      );
    }

    article.publishedAt ??= new Date();
  }

  if (input.status && input.status !== "published") {
    article.publishedAt = undefined;
  }

  if (
    input.status === "approved" ||
    input.status === "published"
  ) {
    article.reviewedBy = new Types.ObjectId(auth.sub);
    article.reviewedAt = new Date();
  }

  if (input.title !== undefined) article.title = input.title;
  if (input.slug !== undefined) article.slug = input.slug;
  if (input.excerpt !== undefined) article.excerpt = input.excerpt;
  if (input.body !== undefined) {
    article.body = sanitizeArticleHtml(input.body);
  }
  if (input.category !== undefined) {
    article.category = input.category
      ? new Types.ObjectId(input.category)
      : undefined;
  }
  if (input.tags !== undefined) {
    article.tags = [...new Set(input.tags.map((tag) => tag.toLowerCase()))];
  }
  if (input.sources !== undefined) {
    article.sources = input.sources.map((source) => new Types.ObjectId(source));
  }
  if (input.seoTitle !== undefined) article.seoTitle = input.seoTitle;
  if (input.seoDescription !== undefined) {
    article.seoDescription = input.seoDescription;
  }
  if (input.status !== undefined) article.status = input.status;

  try {
    await article.save();
    res.json({ data: article });
  } catch (error) {
    handleDuplicateSlug(error);
  }
}

export async function deleteAdminArticle(req: Request, res: Response) {
  const auth = requireAuth(req);
  const { id } = articleIdSchema.parse(req.params);
  const activeUser = await getActiveUser(auth.sub);

  if (!["admin", "editor"].includes(activeUser.role)) {
    throw new HttpError(
      403,
      "FORBIDDEN",
      "Only editors and admins can delete articles",
    );
  }

  const article = await Article.findByIdAndDelete(id);

  if (!article) {
    throw new HttpError(404, "ARTICLE_NOT_FOUND", "Article not found");
  }

  res.status(204).send();
}
