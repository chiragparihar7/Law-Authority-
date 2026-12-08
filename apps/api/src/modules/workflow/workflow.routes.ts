import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middleware/authenticate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import type { ReviewableContentType } from "../../models/ReviewRecord.js";
import { CONTENT_TYPES } from "./workflow.config.js";
import * as workflow from "./workflow.service.js";

const versionSchema = z.object({
  contentVersion: z.coerce.number().int().min(1),
});

export const approveSchema = versionSchema
  .extend({ note: z.string().trim().max(2000).optional() })
  .strict();

export const rejectSchema = versionSchema
  .extend({
    reason: z
      .string()
      .trim()
      .min(10, "Give the reason for rejection (at least 10 characters).")
      .max(2000),
  })
  .strict();

/**
 * Workflow endpoints for one content type, mounted on its admin router:
 *
 *   POST /:id/submit      author, editor, admin   draft|rejected|approved -> in_review
 *   POST /:id/approve     reviewer                in_review -> approved   { contentVersion, note? }
 *   POST /:id/reject      reviewer                in_review -> rejected   { contentVersion, reason }
 *   POST /:id/publish     editor, admin           approved (valid approval) -> published
 *   POST /:id/unpublish   editor, admin           published -> approved | draft
 *   POST /:id/archive     editor, admin           any -> archived
 *   POST /:id/restore     editor, admin           archived -> draft
 *   GET  /:id/reviews     any admin role          review history
 *
 * Route-level `authorize` is a first gate; the service re-checks the role
 * and account status from the database.
 */
export function createWorkflowRouter(type: ReviewableContentType): Router {
  const config = CONTENT_TYPES[type];
  const router = Router();

  router.use(authenticate);

  const respond = (data: unknown) => ({ data });

  router.post(
    "/:id/submit",
    authorize(...workflow.ACTION_ROLES.submit),
    asyncHandler(async (req, res) => {
      res.json(respond(await workflow.submitForReview(config, String(req.params.id), req.auth!.sub)));
    }),
  );

  router.post(
    "/:id/approve",
    authorize(...workflow.ACTION_ROLES.approve),
    asyncHandler(async (req, res) => {
      const input = approveSchema.parse(req.body ?? {});
      res.json(respond(await workflow.approveContent(config, String(req.params.id), req.auth!.sub, input)));
    }),
  );

  router.post(
    "/:id/reject",
    authorize(...workflow.ACTION_ROLES.reject),
    asyncHandler(async (req, res) => {
      const input = rejectSchema.parse(req.body ?? {});
      res.json(respond(await workflow.rejectContent(config, String(req.params.id), req.auth!.sub, input)));
    }),
  );

  router.post(
    "/:id/publish",
    authorize(...workflow.ACTION_ROLES.publish),
    asyncHandler(async (req, res) => {
      res.json(respond(await workflow.publishContent(config, String(req.params.id), req.auth!.sub)));
    }),
  );

  router.post(
    "/:id/unpublish",
    authorize(...workflow.ACTION_ROLES.unpublish),
    asyncHandler(async (req, res) => {
      res.json(respond(await workflow.unpublishContent(config, String(req.params.id), req.auth!.sub)));
    }),
  );

  router.post(
    "/:id/archive",
    authorize(...workflow.ACTION_ROLES.archive),
    asyncHandler(async (req, res) => {
      res.json(respond(await workflow.archiveContent(config, String(req.params.id), req.auth!.sub)));
    }),
  );

  router.post(
    "/:id/restore",
    authorize(...workflow.ACTION_ROLES.restore),
    asyncHandler(async (req, res) => {
      res.json(respond(await workflow.restoreContent(config, String(req.params.id), req.auth!.sub)));
    }),
  );

  router.get(
    "/:id/reviews",
    authorize("author", "reviewer", "editor", "admin"),
    asyncHandler(async (req, res) => {
      res.json(respond(await workflow.listReviewRecords(config, String(req.params.id))));
    }),
  );

  return router;
}
