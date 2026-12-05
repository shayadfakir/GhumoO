import fs from "node:fs";
import path from "node:path";

import { Router, type Response } from "express";
import mongoose from "mongoose";
import multer from "multer";

import { ENV } from "../config/env.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HotelModel } from "../models/Hotel.js";
import { InteractionModel, type InteractionAction } from "../models/Interaction.js";
import { PhotoModel } from "../models/Photo.js";
import { PlaceModel } from "../models/Place.js";
import { PreferenceModel } from "../models/Preference.js";
import { TripModel } from "../models/Trip.js";
import { getPlacesSeed } from "../data/seed.js";
import { recommendHotels, recommendPlaces } from "../services/recommendation.js";
import { getEndToEndTravelGuide, MAJOR_SOURCE_HUBS } from "../services/travelGuide.js";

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
async function callMlService(endpoint: string, method = "POST", body?: unknown): Promise<any> {
  const url = `${ENV.ML_SERVICE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000); // 12s timeout
  try {
    const options: RequestInit = {
      method,
      signal: controller.signal,
    };
    if (body !== undefined && method !== "GET") {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }
    const resp = await fetch(url, options);
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`ML service ${endpoint} returned ${resp.status}: ${text}`);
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

// ── In-Memory Cache for Static Catalog ─────────────────────────────────────
let catalogCache: any[] | null = null;
let catalogCacheTimestamp = 0;
const CATALOG_CACHE_TTL_MS = 60 * 1000; // 60 seconds

// ── GET /catalog ───────────────────────────────────────────────────────────
appRouter.get("/catalog", async (_req, res) => {
  try {
    const now = Date.now();
    if (catalogCache && now - catalogCacheTimestamp < CATALOG_CACHE_TTL_MS) {
      res.setHeader("X-Cache", "HIT");
      return res.json(catalogCache);
    }

    let places: any[] = [];
    if (mongoose.connection.readyState === 1) {
      try {
        places = await PlaceModel.find({}).sort({ id: 1 }).lean();
      } catch {
        places = getPlacesSeed();
      }
    }
    if (!places || places.length === 0) {
      places = getPlacesSeed();
    }

    const normalized = places.map((p) => ({
      ...p,
      budget: p.avgCostPerPerson || 0,
      avg_time_mins: Math.max(60, (p.durationDays || 1) * 480),
    }));

    catalogCache = normalized;
    catalogCacheTimestamp = now;
    res.setHeader("X-Cache", "MISS");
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
// This is the ML-powered recommendation endpoint (TF-IDF + Budget + Popularity + Explanations)
appRouter.post("/recommend/ml", async (req: AuthedRequest, res) => {
  try {
    const { mood, budget, tags, top_k, region_filter } = req.body || {};
    if (!mood || typeof mood !== "string")
      return sendError(res, 400, "mood is required");
    if (!budget || typeof budget !== "number")
      return sendError(res, 400, "budget must be a positive number");

    const result = await callMlService("/recommend", "POST", {
      mood: String(mood).trim(),
      budget: Number(budget),
      tags: Array.isArray(tags) ? tags : [],
      top_k: Number(top_k) || 10,
      region_filter: region_filter ? String(region_filter) : undefined,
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
        is_personalized: false,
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
          why_recommended: ["Recommended based on your query and budget."],
        })),
      });
    } catch (fallbackErr) {
      return sendError(res, 503, "Recommendation service unavailable. Please try again later.");
    }
  }
});

// ── POST /recommend/personalized — Genuine Personalized Recommendations ──
appRouter.post("/recommend/personalized", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const { mood, budget, tags, top_k, region_filter } = req.body || {};
    if (!mood || typeof mood !== "string")
      return sendError(res, 400, "mood is required");
    if (!budget || typeof budget !== "number")
      return sendError(res, 400, "budget must be a positive number");

    // Gather real user history from MongoDB
    const [interactions, completedTrips, pref] = await Promise.all([
      InteractionModel.find({ userId }).sort({ createdAt: -1 }).limit(100).lean(),
      TripModel.find({ userId, status: "completed" }).lean(),
      PreferenceModel.findOne({ username: userId }).lean(),
    ]);

    const likedPlaceIds: number[] = [];
    const historyTagsSet = new Set<string>();

    for (const tag of pref?.historyTags || []) {
      historyTagsSet.add(tag.toLowerCase());
    }

    for (const item of interactions) {
      if (item.action === "destination_save" && item.placeId) {
        likedPlaceIds.push(item.placeId);
      }
      for (const t of item.tags || []) {
        historyTagsSet.add(t.toLowerCase());
      }
    }

    const visitedDestinations = completedTrips.map((t) => t.destination);

    const mlPayload = {
      mood: String(mood).trim(),
      budget: Number(budget),
      tags: Array.isArray(tags) ? tags : [],
      user_history_tags: Array.from(historyTagsSet),
      liked_place_ids: Array.from(new Set(likedPlaceIds)),
      visited_destinations: visitedDestinations,
      top_k: Number(top_k) || 10,
      region_filter: region_filter ? String(region_filter) : undefined,
    };

    const result = await callMlService("/recommend-personalized", "POST", mlPayload);
    res.json(result);
  } catch (err) {
    console.error("[recommend/personalized]", err);
    return sendError(res, 503, "Personalized recommendation service unavailable.");
  }
});

// ── POST /predict-budget — Proxy to ML FastAPI budget predictor ────────────
appRouter.post("/predict-budget", async (req: AuthedRequest, res) => {
  try {
    const {
      region,
      duration_days,
      travelers,
      month,
      hotel_style,
      transport_mode,
      food_preference,
      group_type,
      num_destinations,
    } = req.body || {};

    if (!region || typeof region !== "string")
      return sendError(res, 400, "region is required");
    if (!duration_days || typeof duration_days !== "number")
      return sendError(res, 400, "duration_days must be a number (1-90)");
    if (!travelers || typeof travelers !== "number")
      return sendError(res, 400, "travelers must be a number (1-20)");
    if (!month || typeof month !== "number")
      return sendError(res, 400, "month must be 1-12");

    const result = await callMlService("/predict-budget", "POST", {
      region: String(region).trim(),
      duration_days: Number(duration_days),
      travelers: Number(travelers),
      month: Number(month),
      hotel_style: String(hotel_style || "standard").toLowerCase().trim(),
      transport_mode: transport_mode ? String(transport_mode).toLowerCase().trim() : "train",
      food_preference: food_preference ? String(food_preference).toLowerCase().trim() : "mixed",
      group_type: group_type ? String(group_type).toLowerCase().trim() : "couple",
      num_destinations: Number(num_destinations) || 2,
    });
    res.json(result);
  } catch (err) {
    console.error("[predict-budget]", err);
    // Graceful fallback: return rule-based estimate when ML service is down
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
      confidence_margin: Math.round(margin),
      currency: "INR",
      source: "fallback",
      model_name: "BaselineRuleEstimator",
      inputs: req.body,
    });
  }
});

// ── POST /predict-budget-detailed — Detailed Budget Breakdown from ML ─────
appRouter.post("/predict-budget-detailed", async (req: AuthedRequest, res) => {
  try {
    const {
      region,
      duration_days,
      travelers,
      month,
      hotel_style,
      transport_mode,
      food_preference,
      group_type,
      num_destinations,
    } = req.body || {};

    if (!region || typeof region !== "string")
      return sendError(res, 400, "region is required");
    if (!duration_days || typeof duration_days !== "number")
      return sendError(res, 400, "duration_days must be a number (1-90)");
    if (!travelers || typeof travelers !== "number")
      return sendError(res, 400, "travelers must be a number (1-20)");
    if (!month || typeof month !== "number")
      return sendError(res, 400, "month must be 1-12");

    const result = await callMlService("/predict-budget-detailed", "POST", {
      region: String(region).trim(),
      duration_days: Number(duration_days),
      travelers: Number(travelers),
      month: Number(month),
      hotel_style: String(hotel_style || "standard").toLowerCase().trim(),
      transport_mode: transport_mode ? String(transport_mode).toLowerCase().trim() : "train",
      food_preference: food_preference ? String(food_preference).toLowerCase().trim() : "mixed",
      group_type: group_type ? String(group_type).toLowerCase().trim() : "couple",
      num_destinations: Number(num_destinations) || 2,
    });
    res.json(result);
  } catch (err) {
    console.error("[predict-budget-detailed]", err);
    // Fallback detailed computation
    const days = Number(req.body?.duration_days) || 1;
    const persons = Number(req.body?.travelers) || 1;
    const baseDaily = 3200;
    const total = baseDaily * days * persons;
    return res.json({
      predicted_cost: total,
      confidence_low: total * 0.8,
      confidence_high: total * 1.2,
      confidence_margin: total * 0.2,
      currency: "INR",
      source: "fallback",
      breakdown: {
        accommodation: Math.round(total * 0.38),
        food: Math.round(total * 0.22),
        transportation: Math.round(total * 0.20),
        activities: Math.round(total * 0.12),
        miscellaneous: Math.round(total * 0.08),
      },
      per_person_per_day: Math.round(total / (days * persons)),
      money_saving_tips: ["Book accommodation at least 3 weeks ahead for best rates."],
      inputs: req.body,
    });
  }
});

// ── GET /similar-places/:id — Find Similar Destinations via ML ────────────
appRouter.get("/similar-places/:id", async (req, res) => {
  try {
    const placeId = Number(req.params.id);
    if (!placeId || isNaN(placeId)) return sendError(res, 400, "Invalid place id");

    const result = await callMlService(`/similar-places/${placeId}`, "GET");
    res.json(result);
  } catch (err) {
    console.error("[similar-places]", err);
    return sendError(res, 503, "Similar destinations service unavailable.");
  }
});

// ── POST /optimize-itinerary — Day-wise route optimization via ML ──────────
appRouter.post("/optimize-itinerary", async (req, res) => {
  try {
    let { places, destination, destination_name, duration_days, transport_mode } = req.body || {};
    const destName = destination || destination_name;

    if ((!Array.isArray(places) || places.length === 0) && destName) {
      const term = String(destName).trim().toLowerCase();
      let matched: any[] = [];
      if (mongoose.connection.readyState === 1) {
        matched = await PlaceModel.find({
          $or: [
            { name: new RegExp(term, "i") },
            { destination: new RegExp(term, "i") },
            { region: new RegExp(term, "i") },
            { tags: new RegExp(term, "i") }
          ]
        }).limit(10).lean();
      } else {
        matched = getPlacesSeed().filter((p: any) =>
          [p.name, p.destination, p.region, ...(p.tags || [])]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(term)
        ).slice(0, 10);
      }

      if (matched.length > 0) {
        places = matched.map((p: any) => ({
          id: p.id,
          name: p.name,
          region: p.region || p.destination,
          lat: p.coordinates?.lat || 20.5937,
          lng: p.coordinates?.lng || 78.9629,
          tags: p.tags,
        }));
      }
    }

    if (!Array.isArray(places) || places.length === 0) {
      const anyPlaces =
        mongoose.connection.readyState === 1
          ? await PlaceModel.find({}).limit(8).lean()
          : getPlacesSeed().slice(0, 8);
      places = anyPlaces.map((p: any) => ({
        id: p.id,
        name: p.name,
        region: p.region || p.destination,
        lat: p.coordinates?.lat || 20.5937,
        lng: p.coordinates?.lng || 78.9629,
        tags: p.tags,
      }));
    }

    const result = await callMlService("/optimize-itinerary", "POST", {
      places,
      duration_days: Number(duration_days) || 3,
      transport_mode: transport_mode ? String(transport_mode) : "road",
    });
    res.json(result);
  } catch (err) {
    console.error("[optimize-itinerary]", err);
    return sendError(res, 503, "Itinerary optimization service unavailable.");
  }
});

// ── GET /ml/status — ML Models Status ──────────────────────────────────────
appRouter.get("/ml/status", async (_req, res) => {
  try {
    const result = await callMlService("/models/status", "GET");
    res.json(result);
  } catch (err) {
    res.status(503).json({ error: "ML service unavailable", details: String(err) });
  }
});

// ── GET /ml/datasets/statistics — Dataset statistics ───────────────────────
appRouter.get("/ml/datasets/statistics", async (_req, res) => {
  try {
    const result = await callMlService("/datasets/statistics", "GET");
    res.json(result);
  } catch (err) {
    res.status(503).json({ error: "ML service unavailable", details: String(err) });
  }
});

// ── POST /interactions — Record Authentic User Interaction ─────────────────
appRouter.post("/interactions", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const { action, placeId, placeName, destination, category, tags, metadata } = req.body || {};
    const validActions: InteractionAction[] = [
      "destination_view",
      "destination_save",
      "recommendation_click",
      "recommendation_feedback",
      "trip_create",
      "trip_complete",
    ];

    if (!action || !validActions.includes(action as InteractionAction)) {
      return sendError(res, 400, `action must be one of: ${validActions.join(", ")}`);
    }

    const created = await InteractionModel.create({
      userId,
      action: action as InteractionAction,
      placeId: placeId ? Number(placeId) : undefined,
      placeName: placeName ? String(placeName) : "",
      destination: destination ? String(destination) : "",
      category: category ? String(category) : "",
      tags: Array.isArray(tags) ? tags.map(String) : [],
      metadata: metadata && typeof metadata === "object" ? metadata : {},
      createdAt: new Date(),
    });

    // Automatically sync tags to user's PreferenceModel
    if (Array.isArray(tags) && tags.length > 0) {
      await PreferenceModel.findOneAndUpdate(
        { username: userId },
        { $addToSet: { historyTags: { $each: tags.map((t) => String(t).toLowerCase()) } } },
        { upsert: true }
      );
    }

    res.status(201).json({ success: true, id: created._id });
  } catch (err) {
    console.error("[interactions POST]", err);
    return sendError(res, 500, "Failed to record interaction.");
  }
});

// ── GET /interactions/me — Retrieve User's Genuine History ────────────────
appRouter.get("/interactions/me", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const [recentInteractions, savedPlaces, completedTrips] = await Promise.all([
      InteractionModel.find({ userId }).sort({ createdAt: -1 }).limit(50).lean(),
      InteractionModel.find({ userId, action: "destination_save" }).sort({ createdAt: -1 }).lean(),
      TripModel.find({ userId, status: "completed" }).sort({ createdAt: -1 }).lean(),
    ]);

    const viewCount = recentInteractions.filter((i) => i.action === "destination_view").length;
    const saveCount = savedPlaces.length;

    res.json({
      userId,
      total_interactions: recentInteractions.length,
      view_count: viewCount,
      save_count: saveCount,
      completed_trips_count: completedTrips.length,
      saved_places: savedPlaces.map((s) => ({
        placeId: s.placeId,
        placeName: s.placeName,
        savedAt: s.createdAt,
      })),
      recent_activity: recentInteractions.slice(0, 15).map((i) => ({
        action: i.action,
        placeName: i.placeName,
        destination: i.destination,
        timestamp: i.createdAt,
      })),
    });
  } catch (err) {
    console.error("[interactions/me GET]", err);
    return sendError(res, 500, "Failed to load user interactions.");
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

// ── GET /circuits — Curated Indian Travel Circuits ────────────────────────
appRouter.get("/circuits", async (_req, res) => {
  try {
    const candidatePaths = [
      path.resolve(process.cwd(), "server", "src", "data", "curated_circuits.json"),
      path.resolve(process.cwd(), "src", "data", "curated_circuits.json"),
      path.resolve(process.cwd(), "..", "ml-service", "data", "curated_circuits.json"),
      path.resolve(process.cwd(), "ml-service", "data", "curated_circuits.json"),
    ];
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        const data = JSON.parse(fs.readFileSync(p, "utf-8"));
        return res.json(data);
      }
    }
    return res.json([]);
  } catch (err) {
    console.error("[circuits]", err);
    return sendError(res, 500, "Failed to load curated circuits.");
  }
});

// ── GET /guide/hubs — Major Indian Source Hubs ─────────────────────────────
appRouter.get("/guide/hubs", (_req, res) => {
  res.json(MAJOR_SOURCE_HUBS);
});

// ── GET /guide/destination — Complete Source-to-Destination Guide ──────────
appRouter.get("/guide/destination", (req, res) => {
  try {
    const destination = String(req.query.destination || "Jaipur").trim();
    const source = String(req.query.source || "Delhi").trim();
    const guide = getEndToEndTravelGuide(destination, source);
    return res.json(guide);
  } catch (err) {
    console.error("[guide/destination]", err);
    return sendError(res, 500, "Failed to generate destination travel guide.");
  }
});

// ── GET /places/:id — Detailed Place Profile & Reviews ─────────────────────
appRouter.get("/places/:id", async (req, res) => {
  try {
    const placeId = Number(req.params.id);
    if (!placeId || isNaN(placeId)) return sendError(res, 400, "Invalid place ID");
    const seedPlaces = getPlacesSeed();
    const place = seedPlaces.find((p) => Number(p.id) === placeId);
    if (!place) return sendError(res, 404, "Place not found");
    return res.json(place);
  } catch (err) {
    console.error("[places/:id]", err);
    return sendError(res, 500, "Failed to load place details.");
  }
});

// ── POST /places/:id/reviews — Submit Community Traveler Review ────────────
appRouter.post("/places/:id/reviews", async (req: AuthedRequest, res) => {
  try {
    const placeId = Number(req.params.id);
    if (!placeId || isNaN(placeId)) return sendError(res, 400, "Invalid place ID");

    const author = String(req.body?.author || req.user?.username || "Verified Traveler").trim().slice(0, 60);
    const location = String(req.body?.location || "India").trim().slice(0, 60);
    const travelerStyle = String(req.body?.travelerStyle || "Explorer").trim().slice(0, 40);
    const ratingRaw = Number(req.body?.rating || 5);
    const rating = Math.min(5, Math.max(1, Math.round(ratingRaw * 10) / 10));
    const comment = String(req.body?.comment || "").trim();

    if (comment.length < 10) {
      return sendError(res, 400, "Review comment must be at least 10 characters.");
    }

    const catalogCandidates = [
      path.resolve(process.cwd(), "src", "data", "places_catalog.json"),
      path.resolve(process.cwd(), "server", "src", "data", "places_catalog.json"),
    ];
    const catalogPath = catalogCandidates.find((p) => fs.existsSync(p));
    if (!catalogPath) return sendError(res, 500, "Catalog file missing.");

    const places = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
    const idx = places.findIndex((p: any) => Number(p.id) === placeId);
    if (idx === -1) return sendError(res, 404, "Place not found.");

    const nowDate = new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    const newReview = {
      author,
      location,
      travelerStyle,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
      rating,
      date: nowDate,
      badge: "Community Review",
      comment,
      verified: true,
    };

    const existingReviews = Array.isArray(places[idx].reviews) ? places[idx].reviews : [];
    places[idx].reviews = [newReview, ...existingReviews].slice(0, 25);
    places[idx].reviewCount = Number(places[idx].reviewCount || 100) + 1;
    const prevAvg = Number(places[idx].rating || 4.7);
    places[idx].rating = Math.round(((prevAvg * 9 + rating) / 10) * 100) / 100;

    fs.writeFileSync(catalogPath, JSON.stringify(places, null, 2), "utf-8");
    catalogCache = null; // Invalidate catalog cache so updated review loads immediately

    return res.status(201).json({
      success: true,
      review: newReview,
      place: places[idx],
    });
  } catch (err) {
    console.error("[places/:id/reviews POST]", err);
    return sendError(res, 500, "Failed to submit review.");
  }
});

