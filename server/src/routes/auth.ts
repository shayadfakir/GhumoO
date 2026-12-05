import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import { ENV } from "../config/env.js";
import { UserModel } from "../models/User.js";
import { createAccessToken } from "../utils/jwt.js";

export const authRouter = Router();

// In-memory fallback (with built-in demo accounts) when DB is unavailable
const MEMORY_USERS = new Map<string, { passwordHash: string; role: "traveler" | "admin" }>([
  ["admin", { passwordHash: bcrypt.hashSync("admin123", 10), role: "admin" }],
  ["traveler", { passwordHash: bcrypt.hashSync("ghumo123", 10), role: "traveler" }],
]);

const isDbConnected = () => mongoose.connection.readyState === 1;

function expiresAtFromNow(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
}

// ── POST /register ─────────────────────────────────────────────────────────
authRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "");

    if (username.length < 3)
      return sendError(res, 400, "Username must be at least 3 characters");
    if (password.length < 6)
      return sendError(res, 400, "Password must be at least 6 characters");

    const passwordHash = await bcrypt.hash(password, 10);

    if (isDbConnected()) {
      try {
        const existing = await UserModel.findOne({ username }).lean();
        if (existing) return sendError(res, 409, "Username already exists");
        await UserModel.create({ username, passwordHash, role: "traveler" });
      } catch {
        if (MEMORY_USERS.has(username))
          return sendError(res, 409, "Username already exists");
        MEMORY_USERS.set(username, { passwordHash, role: "traveler" });
      }
    } else {
      if (MEMORY_USERS.has(username))
        return sendError(res, 409, "Username already exists");
      MEMORY_USERS.set(username, { passwordHash, role: "traveler" });
    }

    const expiresAt = expiresAtFromNow(ENV.TOKEN_EXPIRE_MINUTES);
    const accessToken = createAccessToken({ username, role: "traveler", expiresAt });
    return res.status(201).json({
      access_token: accessToken,
      token_type: "bearer",
      expires_at: expiresAt.toISOString(),
      created: true,
    });
  } catch (err) {
    console.error("[register]", err);
    return sendError(res, 500, "Registration failed. Please try again.");
  }
});

// ── POST /login ────────────────────────────────────────────────────────────
authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const username = String(req.body?.username || "").trim();
    const password = String(req.body?.password || "");

    if (!username || !password)
      return sendError(res, 400, "Username and password are required");

    let role: "traveler" | "admin" = "traveler";
    let hash = "";

    if (isDbConnected()) {
      try {
        const user = await UserModel.findOne({ username }).lean();
        if (user) {
          hash = user.passwordHash;
          role = user.role as "traveler" | "admin";
        }
      } catch {
        // fall through to memory check
      }
    }

    if (!hash) {
      const memUser = MEMORY_USERS.get(username);
      if (!memUser) return sendError(res, 401, "Invalid username or password");
      hash = memUser.passwordHash;
      role = memUser.role;
    }

    const ok = await bcrypt.compare(password, hash);
    if (!ok) return sendError(res, 401, "Invalid username or password");

    const expiresAt = expiresAtFromNow(ENV.TOKEN_EXPIRE_MINUTES);
    const accessToken = createAccessToken({ username, role, expiresAt });
    return res.json({
      access_token: accessToken,
      token_type: "bearer",
      expires_at: expiresAt.toISOString(),
    });
  } catch (err) {
    console.error("[login]", err);
    return sendError(res, 500, "Login failed. Please try again.");
  }
});
