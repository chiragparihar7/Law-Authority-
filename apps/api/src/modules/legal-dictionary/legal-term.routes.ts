
import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./legal-term.controller.js";

const router = Router();

router.get("/", asyncHandler(controller.listPublicLegalTerms));
router.get("/:slug", asyncHandler(controller.getPublicLegalTerm));

export default router;
