
import { Router } from "express";
import {
  authenticate,
  authorize,
} from "../../middleware/authenticate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validateBody } from "../../middleware/validate.js";
import {
  createLegalTermSchema,
  updateLegalTermSchema,
} from "./legal-term.schemas.js";
import * as controller from "./admin-legal-terms.controller.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.listAdminLegalTerms),
);

router.get(
  "/:id",
  authorize("author", "reviewer", "editor", "admin"),
  asyncHandler(controller.getAdminLegalTerm),
);

router.post(
  "/",
  authorize("author", "editor", "admin"),
  validateBody(createLegalTermSchema),
  asyncHandler(controller.createAdminLegalTerm),
);

router.patch(
  "/:id",
  authorize("author", "editor", "admin"),
  validateBody(updateLegalTermSchema),
  asyncHandler(controller.updateAdminLegalTerm),
);

router.delete(
  "/:id",
  authorize("editor", "admin"),
  asyncHandler(controller.deleteAdminLegalTerm),
);

export default router;
