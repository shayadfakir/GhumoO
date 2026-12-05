import type { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { ENV } from "../config/env.js";

// ── Rate Limiters ────────────────────────────────────────────────────────────

/**
 * Strict limiter for authentication endpoints to thwart brute-force and credential stuffing.
 * 25 attempts per 15-minute window per IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many authentication attempts. Please try again after 15 minutes.",
  },
});

/**
 * General API rate limiter for standard endpoints.
 * 200 requests per minute per IP.
 */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Rate limit exceeded. Please throttle your requests.",
  },
});

/**
 * AI / ML endpoints limiter (heavy inference calls).
 * 60 requests per minute per IP.
 */
export const mlLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "AI recommendation rate limit reached. Please wait a moment.",
  },
});

// ── NoSQL Injection Sanitization ─────────────────────────────────────────────

/**
 * Recursively strips keys starting with '$' or containing '.' to neutralize
 * MongoDB operator injection attacks in JSON body, query, and params.
 */
function cleanObject(obj: any): any {
  if (obj === null || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(cleanObject);

  const clean: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    // Drop keys that could be interpreted as MongoDB query operators
    if (key.startsWith("$") || key.includes(".")) {
      continue;
    }
    clean[key] = cleanObject(obj[key]);
  }
  return clean;
}

export function sanitizeMongoInput(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === "object") {
    req.body = cleanObject(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = cleanObject(req.query);
  }
  if (req.params && typeof req.params === "object") {
    req.params = cleanObject(req.params);
  }
  next();
}

// ── Request Timeout Middleware ───────────────────────────────────────────────

export function requestTimeout(timeoutMs = 25000) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const timer = setTimeout(() => {
      if (!res.headersSent) {
        res.status(504).json({ error: "Request timeout from upstream gateway" });
      }
    }, timeoutMs);

    res.on("finish", () => clearTimeout(timer));
    res.on("close", () => clearTimeout(timer));
    next();
  };
}

// ── Environment Security Check ───────────────────────────────────────────────

export function validateProductionSecrets() {
  if (ENV.NODE_ENV === "production") {
    if (!ENV.JWT_SECRET || ENV.JWT_SECRET === "change-me" || ENV.JWT_SECRET.length < 16) {
      console.error("FATAL: Insecure JWT_SECRET detected in production! Set a cryptographically strong secret.");
      process.exit(1);
    }
  }
}
