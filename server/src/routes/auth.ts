import { Router } from "express";
import bcrypt from "bcryptjs";

import { ENV } from "../config/env.js";
import { UserModel } from "../models/User.js";
import { createAccessToken } from "../utils/jwt.js";

export const authRouter = Router();
const MEMORY_USERS = new Map<string, { passwordHash: string; role: "traveler" | "admin" }>();

function expiresAtFromNow(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}

authRouter.post("/register", async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (username.length < 3) return res.status(400).send("Username must be at least 3 characters");
  if (password.length < 6) return res.status(400).send("Password must be at least 6 characters");

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const existing = await UserModel.findOne({ username }).lean();
    if (existing) return res.status(409).send("Username already exists");
    await UserModel.create({ username, passwordHash, role: "traveler" });
  } catch {
    // Fallback in case DB is unavailable; keeps auth working for demo.
    if (MEMORY_USERS.has(username)) return res.status(409).send("Username already exists");
    MEMORY_USERS.set(username, { passwordHash, role: "traveler" });
  }

  const expiresAt = expiresAtFromNow(ENV.TOKEN_EXPIRE_MINUTES);
  const accessToken = createAccessToken({ username, role: "traveler", expiresAt });
  return res.json({
    access_token: accessToken,
    token_type: "bearer",
    expires_at: expiresAt.toISOString(),
    created: true
  });
});

authRouter.post("/login", async (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (!username || !password) return res.status(400).send("Username and password are required");

  let role: "traveler" | "admin" = "traveler";
  let hash = "";
  try {
    const user = await UserModel.findOne({ username }).lean();
    if (!user) return res.status(401).send("Invalid username or password");
    hash = user.passwordHash;
    role = user.role as "traveler" | "admin";
  } catch {
    const user = MEMORY_USERS.get(username);
    if (!user) return res.status(401).send("Invalid username or password");
    hash = user.passwordHash;
    role = user.role;
  }

  const ok = await bcrypt.compare(password, hash);
  if (!ok) return res.status(401).send("Invalid username or password");

  const expiresAt = expiresAtFromNow(ENV.TOKEN_EXPIRE_MINUTES);
  const accessToken = createAccessToken({ username, role, expiresAt });
  return res.json({
    access_token: accessToken,
    token_type: "bearer",
    expires_at: expiresAt.toISOString()
  });
});

