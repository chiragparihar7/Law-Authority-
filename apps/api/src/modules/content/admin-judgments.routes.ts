
import { Router } from "express";
import { createWorkflowRouter } from "../workflow/workflow.routes.js";
import {
  authenticate,
  authorize,
} from "../../middleware/authenticate.js";
import * as controller from "./admin-judgments.controller.js";

const router = Router();

router.use(authenticate);

// Legal-review workflow: submit / approve / reject / publish / unpublish /
// archive / restore and review history (see modules/workflow).
router.use(createWorkflowRouter("judgment"));

// List judgments
router.get(
  "/",
  authorize("author", "reviewer", "editor", "admin"),
  controller.listAdminJudgments,
);

// Get a judgment by ID
router.get(
  "/:id",
  authorize("author", "reviewer", "editor", "admin"),
  controller.getAdminJudgment,
);

// Create a judgment
router.post(
  "/",
  authorize("author", "editor", "admin"),
  controller.createJudgment,
);

// Update a judgment
router.patch(
  "/:id",
  authorize("author", "editor", "admin"),
  controller.updateJudgment,
);

// Delete a judgment
router.delete(
  "/:id",
  authorize("editor", "admin"),
  controller.deleteJudgment,
);

export default router;
