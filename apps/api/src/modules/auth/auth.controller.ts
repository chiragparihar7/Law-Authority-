
import type { Request, Response } from "express";
import * as service from "./auth.service.js";

export async function register(req: Request, res: Response) {
  const result = await service.register(req.body);

  res.status(201).json({ data: result });
}

export async function login(req: Request, res: Response) {
  const result = await service.login(req.body);

  res.json({ data: result });
}

export async function adminLogin(req: Request, res: Response) {
  const result = await service.adminLogin(req.body);

  res.json({ data: result });
}

export async function me(req: Request, res: Response) {
  const result = await service.getCurrentUser(req.auth!.sub);

  res.json({ data: result });
}

export async function logout(_req: Request, res: Response) {
  res.json({
    data: {
      message:
        "Signed out on client. Server-side token revocation is not enabled in this starter.",
    },
  });
}
