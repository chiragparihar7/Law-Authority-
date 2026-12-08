import { Router } from "express";
import { authenticate, authorize } from "../../middleware/authenticate.js";
import { validateBody } from "../../middleware/validate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./admin-sources.controller.js";
import { createSourceSchema, updateSourceSchema } from "./source.schemas.js";

/**
 * Admin management of citation sources used by articles.
 * There is deliberately no delete endpoint: sources are part of the
 * evidence trail of reviewed legal content.
 */
const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.listSources),
);

router.get(
  "/:id",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.getSource),
);

router.post(
  "/",
  authorize("author", "editor", "admin"),
  validateBody(createSourceSchema),
  asyncHandler(controller.createSource),
);

router.patch(
  "/:id",
  authorize("editor", "admin"),
  validateBody(updateSourceSchema),
  asyncHandler(controller.updateSource),
);

export default router;
