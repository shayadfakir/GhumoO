import fs from "node:fs";
import path from "node:path";

import { Router, type Response } from "express";
import multer from "multer";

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

// ── GET /recommend ─────────────────────────────────────────────────────────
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
      items,
    });
  } catch (err) {
    console.error("[recommend]", err);
    return sendError(res, 500, "Failed to fetch recommendations.");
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
      items,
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
