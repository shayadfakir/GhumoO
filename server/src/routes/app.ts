import fs from "node:fs";
import path from "node:path";

import { Router, type Response } from "express";
import multer from "multer";

import { ENV } from "../config/env.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HotelModel } from "../models/Hotel.js";
import { PhotoModel } from "../models/Photo.js";
import { PlaceModel } from "../models/Place.js";
import { PreferenceModel } from "../models/Preference.js";
import { recommendHotels, recommendPlaces } from "../services/recommendation.js";

export const appRouter = Router();

// ── File upload setup ──────────────────────────────────────────────────────
const uploadRoot = path.resolve(process.cwd(), "server", "uploads", "photos");
fs.mkdirSync(uploadRoot, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || ".jpg");
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({ storage });

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
}

// ── ML Service proxy helper ────────────────────────────────────────────────
async function callMlService(endpoint: string, body: unknown): Promise<unknown> {
  const url = `${ENV.ML_SERVICE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`ML service returned ${resp.status}: ${text}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timeout);
  }
}

// ── GET / ──────────────────────────────────────────────────────────────────
appRouter.get("/", (_req, res) => {
  res.json({
    app: "Ghumoo MERN API",
    message: "Welcome to Ghumoo Travel Recommendation API",
    docs: "/health",
    health: "ok",
  });
});

// ── GET /catalog ───────────────────────────────────────────────────────────
appRouter.get("/catalog", async (_req, res) => {
  try {
    const places = await PlaceModel.find({}).sort({ id: 1 }).lean();
    const normalized = places.map((p) => ({
      ...p,
      budget: p.avgCostPerPerson || 0,
      avg_time_mins: Math.max(60, (p.durationDays || 1) * 480),
    }));
    res.json(normalized);
  } catch (err) {
    console.error("[catalog]", err);
    return sendError(res, 500, "Failed to load catalog. Please try again.");
  }
});

// ── GET /recommend (internal TF-IDF, no ML service call) ──────────────────
appRouter.get("/recommend", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const budget = Number(req.query.budget || 0);
    const mood = String(req.query.mood || "").trim();
    if (!mood || mood.length < 2)
      return sendError(res, 400, "mood is required (min 2 characters)");

    const username = req.user?.username || "unknown";
    const pref = await PreferenceModel.findOne({ username }).lean();
    const places = await PlaceModel.find({}).lean();
    const items = recommendPlaces({
      places,
      budget,
      mood,
      historyTags: pref?.historyTags || [],
    });
    res.json({
      query_budget: budget,
      query_mood: mood,
      count: items.length,
      items: items.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        tags: p.tags,
        region: p.region,
        budget: p.budget,
        score: p.score,
        matched_tags: p.matched_tags,
        image: p.image,
      })),
    });
  } catch (err) {
    console.error("[recommend]", err);
    return sendError(res, 500, "Failed to fetch recommendations.");
  }
});

// ── POST /recommend/ml — Proxy to ML FastAPI service ──────────────────────
// This is the ML-powered recommendation endpoint (TF-IDF cosine similarity)
appRouter.post("/recommend/ml", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { mood, budget, tags } = req.body || {};
    if (!mood || typeof mood !== "string")
      return sendError(res, 400, "mood is required");
    if (!budget || typeof budget !== "number")
      return sendError(res, 400, "budget must be a positive number");

    const result = await callMlService("/recommend", {
      mood: String(mood).trim(),
      budget: Number(budget),
      tags: Array.isArray(tags) ? tags : [],
    });
    res.json(result);
  } catch (err) {
    console.error("[recommend/ml]", err);
    // Fall back to internal TF-IDF recommender if ML service is down
    console.warn("[recommend/ml] ML service unavailable, falling back to internal recommender");
    try {
      const budget = Number(req.body?.budget || 0);
      const mood = String(req.body?.mood || "").trim();
      const username = req.user?.username || "unknown";
      const pref = await PreferenceModel.findOne({ username }).lean();
      const places = await PlaceModel.find({}).lean();
      const items = recommendPlaces({ places, budget, mood, historyTags: pref?.historyTags || [] });
      return res.json({
        source: "fallback",
        query: mood,
        budget,
        count: items.length,
        recommendations: items.slice(0, 10).map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          tags: p.tags,
          region: p.region || "",
          avg_cost: p.budget,
          popularity: p.popularity,
          similarity_score: p.score,
          budget_fit_score: p.score,
          combined_score: p.score,
          image: p.image,
        })),
      });
    } catch (fallbackErr) {
      return sendError(res, 503, "Recommendation service unavailable. Please try again later.");
    }
  }
});

// ── POST /predict-budget — Proxy to ML FastAPI budget predictor ────────────
appRouter.post("/predict-budget", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { region, duration_days, travelers, month, hotel_style } = req.body || {};
    if (!region || typeof region !== "string")
      return sendError(res, 400, "region is required");
    if (!duration_days || typeof duration_days !== "number")
      return sendError(res, 400, "duration_days must be a number (1-90)");
    if (!travelers || typeof travelers !== "number")
      return sendError(res, 400, "travelers must be a number (1-20)");
    if (!month || typeof month !== "number")
      return sendError(res, 400, "month must be 1-12");
    if (!hotel_style || typeof hotel_style !== "string")
      return sendError(res, 400, "hotel_style is required (budget/standard/premium/luxury)");

    const result = await callMlService("/predict-budget", {
      region: String(region).trim(),
      duration_days: Number(duration_days),
      travelers: Number(travelers),
      month: Number(month),
      hotel_style: String(hotel_style).toLowerCase().trim(),
    });
    res.json(result);
  } catch (err) {
    console.error("[predict-budget]", err);
    // Graceful fallback: return a simple rule-based estimate when ML is down
    const REGION_BASE: Record<string, number> = {
      rajasthan: 3200, goa: 3800, kerala: 3500, uttarakhand: 3000,
      "himachal pradesh": 3400, karnataka: 3100, maharashtra: 2800,
      "uttar pradesh": 2600, ladakh: 4500, "tamil nadu": 2900,
      "west bengal": 2700, punjab: 2500, andaman: 4200,
    };
    const HOTEL_MULT: Record<string, number> = { budget: 0.75, standard: 1.0, premium: 1.45, luxury: 2.1 };
    const region = String(req.body?.region || "").toLowerCase();
    const daily = REGION_BASE[region] || 3000;
    const mult = HOTEL_MULT[String(req.body?.hotel_style || "standard").toLowerCase()] || 1.0;
    const days = Number(req.body?.duration_days) || 1;
    const persons = Number(req.body?.travelers) || 1;
    const predicted = daily * mult * days * persons;
    const margin = predicted * 0.2;
    return res.json({
      predicted_cost: Math.round(predicted),
      confidence_low: Math.round(predicted - margin),
      confidence_high: Math.round(predicted + margin),
      currency: "INR",
      source: "fallback",
      inputs: req.body,
    });
  }
});

// ── GET /recommend-hotels ──────────────────────────────────────────────────
appRouter.get("/recommend-hotels", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const budget = Number(req.query.budget || 0);
    const style = req.query.style ? String(req.query.style) : undefined;
    const username = req.user?.username || "unknown";
    const pref = await PreferenceModel.findOne({ username }).lean();
    const hotels = await HotelModel.find({}).lean();
    const items = recommendHotels({
      hotels,
      budget,
      style: style || pref?.hotelStyle || undefined,
      historyTags: pref?.historyTags || [],
    });
    res.json({
      query_budget: budget,
      query_style: style || pref?.hotelStyle || null,
      count: items.length,
      items: items.map((h) => ({
        id: h.id,
        name: h.name,
        location: h.location,
        roomType: h.roomType,
        avgCostPerNight: h.avgCostPerNight,
        rating: h.rating,
        amenities: h.amenities,
        score: h.score,
        matched_style_amenities: h.matched_style_amenities,
        image: h.image,
      })),
    });
  } catch (err) {
    console.error("[recommend-hotels]", err);
    return sendError(res, 500, "Failed to fetch hotel recommendations.");
  }
});

// ── GET /preferences ───────────────────────────────────────────────────────
appRouter.get("/preferences", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const username = req.user?.username || "unknown";
    const pref = await PreferenceModel.findOne({ username }).lean();
    res.json({
      username,
      history_tags: pref?.historyTags || [],
      hotel_style: pref?.hotelStyle || null,
    });
  } catch (err) {
    console.error("[preferences GET]", err);
    return sendError(res, 500, "Failed to load preferences.");
  }
});

// ── POST /preferences ──────────────────────────────────────────────────────
appRouter.post("/preferences", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const username = req.user?.username || "unknown";
    const historyTags = Array.isArray(req.body?.history_tags)
      ? req.body.history_tags.map((t: unknown) => String(t))
      : undefined;
    const hotelStyle =
      req.body?.hotel_style === undefined ? undefined : String(req.body.hotel_style || "");

    const update: { historyTags?: string[]; hotelStyle?: string } = {};
    if (historyTags !== undefined) update.historyTags = historyTags;
    if (hotelStyle !== undefined) update.hotelStyle = hotelStyle;

    const pref = await PreferenceModel.findOneAndUpdate(
      { username },
      { $set: update },
      { upsert: true, new: true }
    ).lean();

    res.json({
      username,
      history_tags: pref?.historyTags || [],
      hotel_style: pref?.hotelStyle || null,
    });
  } catch (err) {
    console.error("[preferences POST]", err);
    return sendError(res, 500, "Failed to save preferences.");
  }
});

// ── POST /photos ───────────────────────────────────────────────────────────
appRouter.post("/photos", requireAuth, upload.single("file"), async (req: AuthedRequest, res) => {
  try {
    const username = req.user?.username || "unknown";
    const consentRaw = String(req.body?.consent ?? "false").toLowerCase();
    const consent = consentRaw === "true" || consentRaw === "1";
    if (!consent) return sendError(res, 400, "Consent is required to upload");
    if (!req.file) return sendError(res, 400, "Photo file is required");

    const submitRaw = String(req.body?.submit_to_ig ?? "false").toLowerCase();
    const submitToIg = submitRaw === "true" || submitRaw === "1";
    const hashtags = String(req.body?.hashtags || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const url = `/uploads/photos/${req.file.filename}`;
    const saved = await PhotoModel.create({
      username,
      url,
      caption: req.body?.caption ? String(req.body.caption) : "",
      location: req.body?.location ? String(req.body.location) : "",
      hashtags,
      submitToIg,
      consent,
      status: submitToIg ? "submitted" : "draft",
    });

    res.json({
      id: saved._id,
      url: saved.url,
      caption: saved.caption,
      location: saved.location,
      hashtags: saved.hashtags,
      submit_to_ig: saved.submitToIg,
      consent: saved.consent,
      status: saved.status,
      created_at: saved.createdAt,
    });
  } catch (err) {
    console.error("[photos POST]", err);
    return sendError(res, 500, "Failed to upload photo.");
  }
});

// ── GET /photos/me ─────────────────────────────────────────────────────────
appRouter.get("/photos/me", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const username = req.user?.username || "unknown";
    const photos = await PhotoModel.find({ username }).sort({ createdAt: -1 }).lean();
    res.json(
      photos.map((p) => ({
        id: p._id,
        url: p.url,
        caption: p.caption,
        location: p.location,
        hashtags: p.hashtags,
        submit_to_ig: p.submitToIg,
        consent: p.consent,
        status: p.status,
        created_at: p.createdAt,
      }))
    );
  } catch (err) {
    console.error("[photos/me]", err);
    return sendError(res, 500, "Failed to load photos.");
  }
});
