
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
import { CONTENT_TYPES, type WorkflowDoc } from "../workflow/workflow.config.js";
import { editConflict, planContentEdit } from "../workflow/workflow.service.js";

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
      // New articles are drafts, or are submitted straight to legal review.
      status: input.status,
      ...(input.status === "in_review"
        ? {
            submittedForReviewBy: new Types.ObjectId(auth.sub),
            submittedForReviewAt: new Date(),
          }
        : {}),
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

  const article = await Article.findById(id).lean();

  if (!article) {
    throw new HttpError(404, "ARTICLE_NOT_FOUND", "Article not found");
  }

  const privileged = isPrivileged(activeUser.role);
  const ownsArticle = String(article.author) === auth.sub;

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

  await validateReferences(
    input.category === undefined
      ? article.category?.toString()
      : input.category,
    input.sources ?? article.sources.map((sourceId) => sourceId.toString()),
  );

  // Build the change set in the same types the model stores, so the
  // workflow can tell whether legally material content changed.
  const changes: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};

  if (input.title !== undefined) changes.title = input.title;
  if (input.slug !== undefined) changes.slug = input.slug;
  if (input.excerpt !== undefined) changes.excerpt = input.excerpt;
  if (input.body !== undefined) changes.body = sanitizeArticleHtml(input.body);
  if (input.category !== undefined) {
    if (input.category) changes.category = new Types.ObjectId(input.category);
    else unset.category = 1;
  }
  if (input.tags !== undefined) {
    changes.tags = [...new Set(input.tags.map((tag) => tag.toLowerCase()))];
  }
  if (input.sources !== undefined) {
    changes.sources = input.sources.map((source) => new Types.ObjectId(source));
  }
  if (input.seoTitle !== undefined) changes.seoTitle = input.seoTitle;
  if (input.seoDescription !== undefined) {
    changes.seoDescription = input.seoDescription;
  }
  if (input.canonicalUrl !== undefined) {
    if (input.canonicalUrl) changes.canonicalUrl = input.canonicalUrl;
    else unset.canonicalUrl = 1;
  }

  // Status is never changed by an edit. A legally material change bumps the
  // content version and withdraws an approval; on published content it is
  // refused (409) rather than silently unpublishing the article.
  const plan = planContentEdit(
    CONTENT_TYPES.article,
    article as unknown as WorkflowDoc,
    changes,
  );

  const update: Record<string, unknown> = { $set: { ...changes, ...plan.set } };
  const unsetAll = { ...unset, ...plan.unset };
  if (Object.keys(unsetAll).length > 0) update.$unset = unsetAll;

  let updated;
  try {
    updated = await Article.findOneAndUpdate(
      { _id: article._id, ...plan.filter },
      update,
      { new: true, runValidators: true },
    ).lean();
  } catch (error) {
    handleDuplicateSlug(error);
  }

  if (!updated) editConflict();

  res.json({
    data: updated,
    meta: {
      materialChange: plan.materialChange,
      approvalWithdrawn: plan.approvalWithdrawn,
    },
  });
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
