import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import morgan from "morgan";
import path from "node:path";

import { ENV } from "./config/env.js";
import {
  apiLimiter,
  authLimiter,
  sanitizeMongoInput,
  requestTimeout,
  validateProductionSecrets,
} from "./middleware/security.js";
import { authRouter } from "./routes/auth.js";
import { appRouter } from "./routes/app.js";
import { tripsRouter } from "./routes/trips.js";
import { itineraryRouter } from "./routes/itinerary.js";
import { chatRouter } from "./routes/chat.js";
import { ensureSeedData } from "./data/seed.js";

// Validate production secrets upfront
validateProductionSecrets();

const app = express();

// ── Security Headers (Helmet) ──────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false, // Let frontend Vite SPA manage its own resources
  })
);

// ── Request Timeout & Sanitization ─────────────────────────────────────────
app.use(requestTimeout(25000));
app.use(sanitizeMongoInput);

// ── Request logging ────────────────────────────────────────────────────────
app.use(morgan(ENV.NODE_ENV === "production" ? "combined" : "dev"));

// ── Body parsing ───────────────────────────────────────────────────────────
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// ── Rate Limiting ──────────────────────────────────────────────────────────
app.use(apiLimiter);
app.use("/login", authLimiter);
app.use("/register", authLimiter);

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
  const dbState = mongoose.connection.readyState;
  res.json({
    ok: true,
    name: "ghumoo-server",
    status: "healthy",
    time: new Date().toISOString(),
    db: ["disconnected", "connected", "connecting", "disconnecting"][dbState] ?? "unknown",
  });
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.use(authRouter);
app.use("/uploads", express.static(path.resolve(process.cwd(), "server", "uploads")));
app.use("/trips", tripsRouter);
app.use("/itinerary", itineraryRouter);
app.use("/itineraries", itineraryRouter);
app.use("/chat", chatRouter);
app.use(appRouter);

// ── 404 handler ────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// ── Centralized error handler ──────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[CENTRAL_ERROR]", err);
  const isProd = ENV.NODE_ENV === "production";
  const message =
    isProd
      ? "An unexpected internal server error occurred."
      : err instanceof Error
      ? err.message
      : "Internal server error";
  res.status(500).json({ error: message });
});

// ── MongoDB reconnect handler ──────────────────────────────────────────────
function setupMongoEvents() {
  mongoose.connection.on("disconnected", () => {
    console.warn("⚠️  MongoDB disconnected. Attempting reconnect in 5s...");
    setTimeout(async () => {
      try {
        await mongoose.connect(ENV.MONGO_URI);
        console.log("✅ MongoDB reconnected");
      } catch (e) {
        console.error("❌ MongoDB reconnect failed:", e);
      }
    }, 5000);
  });

  mongoose.connection.on("error", (err) => {
    console.error("❌ MongoDB error:", err);
  });

  mongoose.connection.on("connected", () => {
    console.log("✅ MongoDB connection established");
  });
}

// ── Startup ────────────────────────────────────────────────────────────────
async function start() {
  if (ENV.MONGO_URI) {
    try {
      await mongoose.connect(ENV.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      });
      console.log("✅ MongoDB connected");
      setupMongoEvents();

      // Seed an admin user (idempotent)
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
    console.log(`   ML_SERVICE_URL: ${ENV.ML_SERVICE_URL}`);
    console.log(`   CORS origins: ${corsOrigins.join(", ")}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
