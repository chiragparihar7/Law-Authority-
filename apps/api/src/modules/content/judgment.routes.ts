import { Router } from "express";
import {
  listPublicJudgments,
  getPublicJudgment,
} from "./admin-judgments.controller.js";

const router = Router();

router.get("/", listPublicJudgments);
router.get("/:slug", getPublicJudgment);

export default router;