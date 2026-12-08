
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validateBody } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import { loginSchema } from "./auth.schemas.js";
import * as controller from "./auth.controller.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

// Public self-registration is disabled. Accounts are created only by
// authorized administrators (see apps/api/src/scripts).

router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(controller.login),
);

router.post(
  "/admin/login",
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(controller.adminLogin),
);

router.get(
  "/me",
  authenticate,
  asyncHandler(controller.me),
);

router.post(
  "/logout",
  authenticate,
  asyncHandler(controller.logout),
);

export default router;
