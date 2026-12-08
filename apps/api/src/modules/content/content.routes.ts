import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./content.controller.js";

const router = Router();
router.get("/articles", asyncHandler(controller.listArticles));
router.get("/articles/:slug", asyncHandler(controller.getArticle));
router.get("/categories", asyncHandler(controller.listCategories));
router.get("/acts", asyncHandler(controller.listActs));
router.get("/judgments", asyncHandler(controller.listJudgments));
router.get("/legal-terms", asyncHandler(controller.listTerms));
export default router;
