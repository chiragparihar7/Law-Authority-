
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";

import authRoutes from "./modules/auth/auth.routes.js";
import contentRoutes from "./modules/content/content.routes.js";
import adminArticleRoutes from "./modules/content/admin-articles.routes.js";

import judgmentRoutes from "./modules/content/judgment.routes.js";
import adminJudgmentRoutes from "./modules/content/admin-judgments.routes.js";

import legalTermRoutes from "./modules/legal-dictionary/legal-term.routes.js";
import adminLegalTermRoutes from "./modules/legal-dictionary/admin-legal-terms.routes.js";

// Acts module
import actRoutes from "./modules/acts/act.routes.js";
import adminActRoutes from "./modules/acts/admin-acts.routes.js";
import adminSourceRoutes from "./modules/sources/admin-sources.routes.js";

import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";

export const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.WEB_ORIGIN,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "1mb" }));

app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    // The automated test suite sends many requests from one address.
    skip: () => env.NODE_ENV === "test",
  }),
);

// Health check
app.get("/api/v1/health", (_req, res) =>
  res.json({
    data: {
      status: "ok",
      service: "lawauthority-api",
      timestamp: new Date().toISOString(),
    },
  }),
);

// Authentication routes
app.use("/api/v1/auth", authRoutes);

// Existing public content routes
app.use("/api/v1", contentRoutes);

// Protected article management routes
app.use("/api/v1/admin/articles", adminArticleRoutes);

// Public judgment routes
app.use("/api/v1/content/judgments", judgmentRoutes);

// Protected judgment management routes
app.use("/api/v1/admin/judgments", adminJudgmentRoutes);

// Public legal dictionary routes
app.use("/api/v1/content/legal-terms", legalTermRoutes);

// Protected legal dictionary management routes
app.use("/api/v1/admin/legal-terms", adminLegalTermRoutes);

// Public Acts routes
app.use("/api/v1/content/acts", actRoutes);

// Protected Acts management routes
app.use("/api/v1/admin/acts", adminActRoutes);

// Protected citation source management (no public routes)
app.use("/api/v1/admin/sources", adminSourceRoutes);

// Error handling — keep these last
app.use(notFound);
app.use(errorHandler);
