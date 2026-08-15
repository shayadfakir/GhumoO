import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";

export type AuthedRequest = Request & {
  user?: { username: string; role: string };
};

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const raw = req.header("Authorization") || "";
  const parts = raw.split(" ");
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") {
    return res.status(401).json({ error: "Authorization header missing or invalid" });
  }

  try {
    const claims = verifyAccessToken(parts[1]);
    req.user = { username: claims.sub, role: String(claims.role || "traveler") };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token. Please log in again." });
  }
}
