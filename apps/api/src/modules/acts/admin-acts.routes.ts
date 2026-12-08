
import { Router } from "express";
import { createWorkflowRouter } from "../workflow/workflow.routes.js";
import {
  authenticate,
  authorize,
} from "../../middleware/authenticate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validateBody } from "../../middleware/validate.js";
import {
  createActSchema,
  updateActSchema,
} from "./act.schemas.js";
import * as controller from "./admin-acts.controller.js";

const router = Router();

router.use(authenticate);

// Legal-review workflow: submit / approve / reject / publish / unpublish /
// archive / restore and review history (see modules/workflow).
router.use(createWorkflowRouter("act"));

router.get(
  "/",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.listAdminActs),
);

router.get(
  "/:id",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.getAdminAct),
);

router.post(
  "/",
  authorize("author", "editor", "admin"),
  validateBody(createActSchema),
  asyncHandler(controller.createAdminAct),
);

router.patch(
  "/:id",
  authorize("author", "editor", "admin"),
  validateBody(updateActSchema),
  asyncHandler(controller.updateAdminAct),
);

router.delete(
  "/:id",
  authorize("editor", "admin"),
  asyncHandler(controller.deleteAdminAct),
);

export default router;
