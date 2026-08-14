import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import mongoose from "mongoose";
import morgan from "morgan";
import path from "node:path";

import { ENV } from "./config/env.js";
import { authRouter } from "./routes/auth.js";
import { appRouter } from "./routes/app.js";
import { tripsRouter } from "./routes/trips.js";
import { ensureSeedData } from "./data/seed.js";

const app = express();

// ── Request logging ────────────────────────────────────────────────────────
app.use(morgan("dev"));

// ── Body parsing ───────────────────────────────────────────────────────────
app.use(express.json({ limit: "2mb" }));

// ── CORS ───────────────────────────────────────────────────────────────────
const corsOrigins = ENV.CORS_ORIGINS.split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  })
);

// ── Health check ───────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ ok: true, name: "ghumoo-server", time: new Date().toISOString() });
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.use(authRouter);
app.use("/uploads", express.static(path.resolve(process.cwd(), "server", "uploads")));
app.use("/trips", tripsRouter);
app.use(appRouter);

// ── 404 handler ────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// ── Centralized error handler ──────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[ERROR]", err);
  const message =
    err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({ error: message });
});

// ── Startup ────────────────────────────────────────────────────────────────
async function start() {
  if (ENV.MONGO_URI) {
    try {
      await mongoose.connect(ENV.MONGO_URI);
      console.log("✅ MongoDB connected");

      // Seed a demo admin user (idempotent)
      const { UserModel } = await import("./models/User.js");
      const bcrypt = (await import("bcryptjs")).default;
      const admin = await UserModel.findOne({ username: "admin" }).lean();
      if (!admin) {
        const passwordHash = await bcrypt.hash("admin123", 10);
        await UserModel.create({ username: "admin", passwordHash, role: "admin" });
        console.log("✅ Seeded admin user");
      }
      await ensureSeedData();
    } catch (dbErr) {
      console.warn("⚠️  MongoDB unavailable. API started in limited mode.", dbErr);
    }
  } else {
    console.warn("⚠️  MONGO_URI missing. API started in limited mode.");
  }

  app.listen(ENV.PORT, "0.0.0.0", () => {
    console.log(`🚀 API listening on http://127.0.0.1:${ENV.PORT}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
