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

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 8000),
  MONGO_URI: process.env.MONGO_URI || "",
  JWT_SECRET: process.env.JWT_SECRET || "change-me",
  TOKEN_EXPIRE_MINUTES: Number(process.env.TOKEN_EXPIRE_MINUTES || 60),
  CORS_ORIGINS:
    process.env.CORS_ORIGINS ||
    "http://localhost:8080,http://127.0.0.1:8080,http://localhost:5173,http://127.0.0.1:5173"
};

