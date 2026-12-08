
import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./act.controller.js";

const router = Router();

router.get("/", asyncHandler(controller.listPublicActs));
router.get("/:slug", asyncHandler(controller.getPublicAct));

export default router;
