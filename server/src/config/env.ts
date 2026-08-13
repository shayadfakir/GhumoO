import dotenv from "dotenv";

dotenv.config();

export function getEnv(key: string, fallback?: string): string {
  const val = process.env[key];
  if (val === undefined || val === "") {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing env var: ${key}`);
  }
  return val;
}

// ---------------------------------------------------------------------------
// CORS helper
// ---------------------------------------------------------------------------
// In production, set FRONTEND_URL to your Vercel deployment URL.
// CORS_ORIGINS is the authoritative comma-separated allowlist; if it is not
// set we fall back to the localhost dev origins + FRONTEND_URL (if provided).
function buildCorsOrigins(): string {
  const explicit = process.env.CORS_ORIGINS;
  if (explicit) return explicit;

  const devOrigins = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];

  const frontendUrl = process.env.FRONTEND_URL?.trim();
  if (frontendUrl) devOrigins.push(frontendUrl);

  return devOrigins.join(",");
}

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 8000),
  MONGO_URI: process.env.MONGO_URI || "",
  JWT_SECRET: process.env.JWT_SECRET || "change-me",
  TOKEN_EXPIRE_MINUTES: Number(process.env.TOKEN_EXPIRE_MINUTES || 60),
  /** Canonical frontend origin used as CORS allow-origin (Vercel URL in prod) */
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",
  /** Full comma-separated CORS allowlist consumed by the Express cors() middleware */
  CORS_ORIGINS: buildCorsOrigins(),
  /** URL of the FastAPI ML microservice */
  ML_SERVICE_URL: process.env.ML_SERVICE_URL || "http://127.0.0.1:8001",
};
