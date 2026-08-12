import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import path from "node:path";

import { ENV } from "./config/env.js";
import { authRouter } from "./routes/auth.js";
import { appRouter } from "./routes/app.js";
import { tripsRouter } from "./routes/trips.js";
import { ensureSeedData } from "./data/seed.js";

const app = express();

app.use(express.json({ limit: "2mb" }));

const corsOrigins = ENV.CORS_ORIGINS.split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: corsOrigins,
    credentials: true
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, name: "ghumoo-server", time: new Date().toISOString() });
});

app.use(authRouter);
app.use("/uploads", express.static(path.resolve(process.cwd(), "server", "uploads")));
app.use("/trips", tripsRouter);
app.use(appRouter);

async function start() {
  if (ENV.MONGO_URI) {
    try {
      await mongoose.connect(ENV.MONGO_URI);

      // Seed a demo admin user (idempotent)
      const { UserModel } = await import("./models/User.js");
      const bcrypt = (await import("bcryptjs")).default;
      const admin = await UserModel.findOne({ username: "admin" }).lean();
      if (!admin) {
        const passwordHash = await bcrypt.hash("admin123", 10);
        await UserModel.create({ username: "admin", passwordHash, role: "admin" });
      }
      await ensureSeedData();
    } catch (dbErr) {
      // eslint-disable-next-line no-console
      console.warn("MongoDB unavailable. API started in limited mode.", dbErr);
    }
  } else {
    // eslint-disable-next-line no-console
    console.warn("MONGO_URI missing. API started in limited mode.");
  }

  app.listen(ENV.PORT, "0.0.0.0", () => {
    // eslint-disable-next-line no-console
    console.log(`API listening on http://127.0.0.1:${ENV.PORT}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

