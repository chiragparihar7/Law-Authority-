import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

export type UserRole = "reader" | "author" | "reviewer" | "editor" | "admin";
export interface AuthPayload {
  sub: string;
  role: UserRole;
  email: string;
}
declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer "))
    return next(
      new HttpError(401, "UNAUTHENTICATED", "Authentication required"),
    );
  try {
    req.auth = jwt.verify(
      header.slice(7),
      env.JWT_ACCESS_SECRET,
    ) as AuthPayload;
    next();
  } catch {
    next(
      new HttpError(401, "INVALID_TOKEN", "Access token is invalid or expired"),
    );
  }
};

export const authorize =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.auth)
      return next(
        new HttpError(401, "UNAUTHENTICATED", "Authentication required"),
      );
    if (!roles.includes(req.auth.role))
      return next(
        new HttpError(403, "FORBIDDEN", "You do not have permission"),
      );
    next();
  };
