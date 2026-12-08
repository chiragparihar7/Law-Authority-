
import { Router } from "express";
import { createWorkflowRouter } from "../workflow/workflow.routes.js";
import { authenticate, authorize } from "../../middleware/authenticate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./admin-articles.controller.js";

const router = Router();

router.use(authenticate);

// Legal-review workflow: submit / approve / reject / publish / unpublish /
// archive / restore and review history (see modules/workflow).
router.use(createWorkflowRouter("article"));

router.get(
  "/",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.listAdminArticles),
);

router.get(
  "/:id",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.getAdminArticle),
);

router.post(
  "/",
  authorize("author", "editor", "admin"),
  asyncHandler(controller.createAdminArticle),
);

router.patch(
  "/:id",
  authorize("author", "editor", "admin"),
  asyncHandler(controller.updateAdminArticle),
);

router.delete(
  "/:id",
  authorize("editor", "admin"),
  asyncHandler(controller.deleteAdminArticle),
);

export default router;
