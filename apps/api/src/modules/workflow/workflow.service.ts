import { Types } from "mongoose";
import { ReviewRecord } from "../../models/ReviewRecord.js";
import { User } from "../../models/User.js";
import type { UserRole } from "../../middleware/authenticate.js";
import { HttpError } from "../../utils/httpError.js";
import { computeContentHash, materialSnapshot } from "./contentHash.js";
import type { ContentTypeConfig, WorkflowDoc } from "./workflow.config.js";

/**
 * Legal-review workflow (CLAUDE.md §4, blueprint §05/§06).
 *
 * Separation of duties:
 * - Only a `reviewer` (Legal Reviewer / Advocate) can approve or reject.
 * - Only an `editor` or `admin` can publish, and only content whose current
 *   material fields still match the hash the reviewer approved.
 * - Nobody can publish rejected or unreviewed content; there is no override.
 * - AI agents must never be given the `reviewer` role: approval authority is
 *   tied to the human reviewer account recorded on every ReviewRecord.
 *
 * Roles are re-read from the database for every transition, so a demoted
 * or suspended account cannot act on a still-valid access token.
 */
export const WORKFLOW_ACTIONS = [
  "submit",
  "approve",
  "reject",
  "publish",
  "unpublish",
  "archive",
  "restore",
] as const;

export type WorkflowAction = (typeof WORKFLOW_ACTIONS)[number];

export const ACTION_ROLES: Record<WorkflowAction, readonly UserRole[]> = {
  submit: ["author", "editor", "admin"],
  approve: ["reviewer"],
  reject: ["reviewer"],
  publish: ["editor", "admin"],
  unpublish: ["editor", "admin"],
  archive: ["editor", "admin"],
  restore: ["editor", "admin"],
};

export interface Actor {
  id: string;
  role: UserRole;
}

function conflict(code: string, message: string): never {
  throw new HttpError(409, code, message);
}

/** Load the acting user from the database and check the action is allowed. */
export async function loadActor(userId: string, action: WorkflowAction): Promise<Actor> {
  const user = await User.findById(userId).select("role status").lean();

  if (!user || user.status !== "active") {
    throw new HttpError(403, "ACCOUNT_INACTIVE", "An active account is required.");
  }

  const role = user.role as UserRole;

  if (!ACTION_ROLES[action].includes(role)) {
    throw new HttpError(
      403,
      "FORBIDDEN",
      action === "approve" || action === "reject"
        ? "Only the legal reviewer can approve or reject content."
        : `Your role cannot ${action} content.`,
    );
  }

  return { id: String(user._id), role };
}

export function currentVersion(doc: { contentVersion?: number }): number {
  return doc.contentVersion ?? 1;
}

/**
 * Filter matching the version that was read. Records created before
 * versioning existed have no `contentVersion` field; they count as v1.
 */
export function versionFilter(doc: { contentVersion?: number }) {
  const version = currentVersion(doc);
  return { contentVersion: version === 1 ? { $in: [1, null] } : version };
}

/** True when the stored approval still matches the content exactly. */
export function hasValidApproval(config: ContentTypeConfig, doc: WorkflowDoc): boolean {
  const approval = doc.approval as
    | { contentHash?: string; contentVersion?: number }
    | undefined;

  return Boolean(
    approval?.contentHash &&
      approval.contentVersion === currentVersion(doc) &&
      approval.contentHash === computeContentHash(config, doc),
  );
}

async function loadDoc(config: ContentTypeConfig, id: string): Promise<WorkflowDoc> {
  if (!Types.ObjectId.isValid(id)) {
    throw new HttpError(400, "INVALID_ID", `Invalid ${config.label.toLowerCase()} ID.`);
  }

  const doc = (await config.model.findById(id).lean()) as WorkflowDoc | null;

  if (!doc) {
    throw new HttpError(404, "NOT_FOUND", `${config.label} not found.`);
  }

  return doc;
}

function requireStatus(doc: WorkflowDoc, allowed: readonly string[], action: string) {
  const status = doc.status ?? "draft";

  if (!allowed.includes(status)) {
    conflict(
      "INVALID_TRANSITION",
      `Cannot ${action} content that is ${status.replace("_", " ")}.`,
    );
  }
}

function requireReviewedVersion(doc: WorkflowDoc, reviewedVersion: number) {
  if (reviewedVersion !== currentVersion(doc)) {
    conflict(
      "STALE_VERSION",
      `This content changed after you opened it (you reviewed version ${reviewedVersion}; ` +
        `the current version is ${currentVersion(doc)}). Reload and review the current version.`,
    );
  }
}

/** Atomic, condition-guarded update; a concurrent change produces 409. */
async function guardedUpdate(
  config: ContentTypeConfig,
  doc: WorkflowDoc,
  extraFilter: Record<string, unknown>,
  update: Record<string, unknown>,
): Promise<WorkflowDoc> {
  const updated = (await config.model
    .findOneAndUpdate(
      { _id: doc._id, status: doc.status ?? "draft", ...versionFilter(doc), ...extraFilter },
      update,
      { new: true, runValidators: true },
    )
    .lean()) as WorkflowDoc | null;

  if (!updated) {
    conflict(
      "CONCURRENT_CHANGE",
      "The content changed while this action was being processed. Reload and try again.",
    );
  }

  return updated;
}

export async function submitForReview(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
): Promise<WorkflowDoc> {
  const actor = await loadActor(actorId, "submit");
  const doc = await loadDoc(config, id);

  // Approved content may be voluntarily re-submitted; this withdraws the
  // existing approval so the reviewer decides again.
  requireStatus(doc, ["draft", "rejected", "approved"], "submit");

  if (config.hasAuthor && actor.role === "author" && String(doc.author) !== actor.id) {
    throw new HttpError(403, "FORBIDDEN", "Authors can only submit their own content.");
  }

  return guardedUpdate(config, doc, {}, {
    $set: {
      status: "in_review",
      submittedForReviewBy: new Types.ObjectId(actor.id),
      submittedForReviewAt: new Date(),
    },
    $unset: { approval: 1 },
  });
}

async function recordDecision(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
  decision: "approved" | "rejected",
  input: { contentVersion: number; reason?: string },
): Promise<WorkflowDoc> {
  const actor = await loadActor(actorId, decision === "approved" ? "approve" : "reject");
  const doc = await loadDoc(config, id);

  requireStatus(doc, ["in_review"], decision === "approved" ? "approve" : "reject");
  requireReviewedVersion(doc, input.contentVersion);

  const now = new Date();
  const reviewer = new Types.ObjectId(actor.id);
  const reviewRecordId = new Types.ObjectId();
  const contentHash = computeContentHash(config, doc);
  const reason = input.reason?.trim() || undefined;

  const lastReview = { decision, reviewer, reviewRecord: reviewRecordId, reason, decidedAt: now };

  const set: Record<string, unknown> = { status: decision, lastReview };
  const update: Record<string, unknown> = { $set: set };

  if (decision === "approved") {
    set.approval = {
      reviewer,
      reviewRecord: reviewRecordId,
      contentVersion: currentVersion(doc),
      contentHash,
      approvedAt: now,
    };
    // Legacy reviewer fields (Article, Judgment) now reflect real legal review.
    set.reviewedBy = reviewer;
    set.reviewedAt = now;
  } else {
    update.$unset = { approval: 1 };
  }

  // Update the content first (atomically, only if still in review at the
  // reviewed version), then write the append-only record. If writing the
  // record fails, the decision is rolled back so no approval exists without
  // its record.
  const updated = await guardedUpdate(config, doc, {}, update);

  try {
    await ReviewRecord.create({
      _id: reviewRecordId,
      contentType: config.type,
      contentId: doc._id,
      decision,
      reviewer,
      contentVersion: currentVersion(doc),
      contentHash,
      snapshot: materialSnapshot(config, doc),
      reason,
    });
  } catch (error) {
    await config.model.updateOne(
      { _id: doc._id, "lastReview.reviewRecord": reviewRecordId },
      { $set: { status: "in_review" }, $unset: { approval: 1, lastReview: 1 } },
    );
    throw error;
  }

  return updated;
}

export function approveContent(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
  input: { contentVersion: number; note?: string },
) {
  return recordDecision(config, id, actorId, "approved", {
    contentVersion: input.contentVersion,
    reason: input.note,
  });
}

export function rejectContent(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
  input: { contentVersion: number; reason: string },
) {
  return recordDecision(config, id, actorId, "rejected", input);
}

export async function publishContent(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
): Promise<WorkflowDoc> {
  await loadActor(actorId, "publish");
  const doc = await loadDoc(config, id);

  requireStatus(doc, ["approved"], "publish");

  if (!hasValidApproval(config, doc)) {
    conflict(
      "APPROVAL_REQUIRED",
      "This content does not have a valid legal approval for its current version. " +
        "Submit it for legal review.",
    );
  }

  const requirement = config.publishRequirements?.(doc);
  if (requirement) {
    throw new HttpError(400, "PUBLISH_REQUIREMENTS_NOT_MET", requirement);
  }

  const approval = doc.approval as { contentHash: string };
  const set: Record<string, unknown> = { status: "published" };
  if ("publishedAt" in config.model.schema.paths && !doc.publishedAt) {
    set.publishedAt = new Date();
  }

  return guardedUpdate(
    config,
    doc,
    { "approval.contentHash": approval.contentHash },
    { $set: set },
  );
}

export async function unpublishContent(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
): Promise<WorkflowDoc> {
  await loadActor(actorId, "unpublish");
  const doc = await loadDoc(config, id);

  requireStatus(doc, ["published"], "unpublish");

  // Unchanged, still-approved content returns to "approved" and can be
  // republished; content published before review existed returns to draft.
  if (hasValidApproval(config, doc)) {
    return guardedUpdate(config, doc, {}, { $set: { status: "approved" } });
  }

  return guardedUpdate(config, doc, {}, {
    $set: { status: "draft" },
    $unset: { approval: 1 },
  });
}

export async function archiveContent(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
): Promise<WorkflowDoc> {
  await loadActor(actorId, "archive");
  const doc = await loadDoc(config, id);

  requireStatus(doc, ["draft", "in_review", "approved", "rejected", "published"], "archive");

  return guardedUpdate(config, doc, {}, { $set: { status: "archived" } });
}

export async function restoreContent(
  config: ContentTypeConfig,
  id: string,
  actorId: string,
): Promise<WorkflowDoc> {
  await loadActor(actorId, "restore");
  const doc = await loadDoc(config, id);

  requireStatus(doc, ["archived"], "restore");

  // Restored content always needs fresh legal review before publication.
  return guardedUpdate(config, doc, {}, {
    $set: { status: "draft" },
    $unset: { approval: 1 },
  });
}

/**
 * Decide how an ordinary edit interacts with the review state. Call it with
 * the stored document and the normalised incoming values (same types the
 * model stores). Returns the extra fields to set and the filter that makes
 * the edit atomic.
 */
export function planContentEdit(
  config: ContentTypeConfig,
  existing: WorkflowDoc,
  changes: Record<string, unknown>,
): {
  set: Record<string, unknown>;
  unset: Record<string, 1>;
  filter: Record<string, unknown>;
  materialChange: boolean;
  approvalWithdrawn: boolean;
} {
  // Mongoose ignores `undefined` in updates, so they are not changes.
  const definedChanges = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined),
  );
  const before = computeContentHash(config, existing);
  const after = computeContentHash(config, { ...existing, ...definedChanges });
  const status = existing.status ?? "draft";
  const filter = { status, ...versionFilter(existing) };

  if (before === after) {
    return { set: {}, unset: {}, filter, materialChange: false, approvalWithdrawn: false };
  }

  if (status === "published") {
    conflict(
      "PUBLISHED_CONTENT_LOCKED",
      `This ${config.label.toLowerCase()} is published. Its legal content ` +
        `(${config.materialFields.join(", ")}) cannot be changed while it is live, ` +
        "because the change would not have been legally reviewed. Unpublish it first; " +
        "the edited version will then need legal approval before it can be republished. " +
        "Presentation fields (such as SEO fields, tags and slug) can still be edited.",
    );
  }

  const set: Record<string, unknown> = { contentVersion: currentVersion(existing) + 1 };
  const unset: Record<string, 1> = {};
  let approvalWithdrawn = false;

  if (status === "approved") {
    // A legally material change invalidates the approval.
    set.status = "draft";
    unset.approval = 1;
    approvalWithdrawn = true;
  }

  return { set, unset, filter, materialChange: true, approvalWithdrawn };
}

export function editConflict(): never {
  conflict(
    "CONCURRENT_CHANGE",
    "The content changed while you were editing (for example, its review status changed). " +
      "Reload and apply your changes again.",
  );
}

export async function listReviewRecords(config: ContentTypeConfig, id: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw new HttpError(400, "INVALID_ID", `Invalid ${config.label.toLowerCase()} ID.`);
  }

  return ReviewRecord.find({ contentType: config.type, contentId: id })
    .select("-snapshot")
    .populate("reviewer", "name email")
    .sort({ createdAt: -1 })
    .lean();
}
