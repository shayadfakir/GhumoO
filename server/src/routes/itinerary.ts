import { Router, type Response, type Request } from "express";
import mongoose from "mongoose";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { ItineraryModel, type ItineraryDoc } from "../models/Itinerary.js";
import { PlaceModel } from "../models/Place.js";
import { getPlacesSeed } from "../data/seed.js";
import { ENV } from "../config/env.js";

export const itineraryRouter = Router();
const MEMORY_ITINERARIES = new Map<string, any>();

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
}

async function callMlService(endpoint: string, method = "POST", body?: unknown): Promise<any> {
  const url = `${ENV.ML_SERVICE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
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

function serializeItinerary(doc: any) {
  return {
    id: String(doc._id),
    userId: doc.userId,
    title: doc.title,
    starting_location: doc.starting_location,
    destination: doc.destination,
    startDate: doc.startDate,
    endDate: doc.endDate,
    duration_days: doc.duration_days,
    travelers: doc.travelers,
    total_budget: doc.total_budget,
    pace: doc.pace,
    transport_mode: doc.transport_mode,
    optimization_algorithm: doc.optimization_algorithm,
    mapping_provider: doc.mapping_provider,
    total_places_visited: doc.total_places_visited,
    total_travel_distance_km: doc.total_travel_distance_km,
    days: doc.days,
    createdAt: doc.createdAt?.toISOString() || new Date().toISOString(),
    updatedAt: doc.updatedAt?.toISOString(),
  };
}

// ── POST /itinerary/generate ───────────────────────────────────────────────
itineraryRouter.post("/generate", async (req: AuthedRequest, res) => {
  try {
    const {
      starting_location,
      destination,
      startDate,
      endDate,
      duration_days,
      travelers,
      total_budget,
      travel_interests,
      preferred_activities,
      pace,
      transport_mode,
      excluded_places,
    } = req.body || {};

    if (!destination || typeof destination !== "string") {
      return sendError(res, 400, "destination is required");
    }

    // Resolve duration days from dates or explicit parameter
    let daysCount = Number(duration_days) || 3;
    if (startDate && endDate) {
      const startMs = new Date(startDate).getTime();
      const endMs = new Date(endDate).getTime();
      const calcDays = Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24));
      if (calcDays > 0) daysCount = Math.min(30, calcDays);
    }

    // Query candidate places from MongoDB PlaceModel (or seed catalog when DB offline)
    const destTerm = String(destination).trim().toLowerCase();
    let matchedPlaces: any[] = [];
    if (mongoose.connection.readyState === 1) {
      matchedPlaces = await PlaceModel.find({
        $or: [
          { name: new RegExp(destTerm, "i") },
          { destination: new RegExp(destTerm, "i") },
          { region: new RegExp(destTerm, "i") },
          { tags: new RegExp(destTerm, "i") },
        ],
      }).lean();
    } else {
      matchedPlaces = getPlacesSeed().filter((p: any) =>
        [p.name, p.destination, p.region, ...(p.tags || [])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(destTerm)
      );
    }

    const candidatePlaces = matchedPlaces.map((p) => ({
      id: p.id,
      name: p.name,
      region: p.region || p.destination,
      lat: p.coordinates?.lat || 20.5937,
      lng: p.coordinates?.lng || 78.9629,
      tags: p.tags,
      avg_cost: p.avgCostPerPerson || 400,
      popularity: p.popularity || 80,
      image: p.image,
      description: p.description,
      category: (p as any).category || (p.tags && p.tags[0]) || "Sightseeing",
    }));

    // Call ML Microservice OR-Tools optimizer
    let itineraryData: any;
    try {
      itineraryData = await callMlService("/itinerary/generate-intelligent", "POST", {
        starting_location: starting_location || "Mumbai",
        destination: String(destination).trim(),
        duration_days: daysCount,
        travelers: Number(travelers) || 2,
        total_budget: Number(total_budget) || 25000,
        travel_interests: Array.isArray(travel_interests) ? travel_interests : [],
        preferred_activities: Array.isArray(preferred_activities) ? preferred_activities : [],
        pace: pace || "balanced",
        transport_mode: transport_mode || "car",
        excluded_places: Array.isArray(excluded_places) ? excluded_places : [],
        candidate_places: candidatePlaces.length > 0 ? candidatePlaces : undefined,
      });
    } catch (mlErr) {
      console.warn("[itinerary/generate] ML service fallback:", mlErr);
      // Construct fallback schedule if ML service is temporarily down
      itineraryData = {
        starting_location: starting_location || "Mumbai",
        destination,
        duration_days: daysCount,
        travelers: Number(travelers) || 2,
        total_budget: Number(total_budget) || 25000,
        pace: pace || "balanced",
        transport_mode: transport_mode || "car",
        optimization_algorithm: "Heuristic Fallback Routing",
        mapping_provider: "OpenStreetMap / Leaflet",
        total_places_visited: candidatePlaces.length,
        total_travel_distance_km: 45.0,
        days: Array.from({ length: daysCount }).map((_, i) => ({
          day_number: i + 1,
          title: `Day ${i + 1}: Highlights of ${destination}`,
          attractions: candidatePlaces.slice(i * 2, (i + 1) * 2).map((cp, cIdx) => ({
            slot: cIdx === 0 ? "Morning" : "Afternoon",
            time_slot: cIdx === 0 ? "09:30 AM – 12:30 PM" : "02:00 PM – 05:00 PM",
            place_id: cp.id,
            name: cp.name,
            category: cp.category,
            description: cp.description,
            lat: cp.lat,
            lng: cp.lng,
            image: cp.image,
            visit_duration_hours: 2.5,
            distance_from_prev_km: cIdx === 0 ? 0.0 : 8.5,
            travel_time_minutes: cIdx === 0 ? 0 : 25,
            estimated_cost: 350.0,
            why_selected: ["Featured landmark in destination"],
            is_locked: false,
          })),
          total_travel_km: 8.5,
          total_active_hours: 5.5,
          estimated_transport_cost: 450.0,
          estimated_food_cost: 800.0,
          estimated_stay_cost: 1500.0,
          estimated_activities_cost: 700.0,
          total_day_budget: 3450.0,
        })),
      };
    }

    // If user is authenticated & DB connected, save to MongoDB (else store in memory map)
    const userId = (req as AuthedRequest).user?.username;
    let savedDoc: any = null;
    if (userId && mongoose.connection.readyState === 1) {
      savedDoc = await ItineraryModel.create({
        userId,
        title: `${daysCount}-Day ${destination} Itinerary`,
        starting_location: itineraryData.starting_location,
        destination: itineraryData.destination,
        startDate: startDate || new Date().toISOString().split("T")[0],
        endDate: endDate,
        duration_days: itineraryData.duration_days,
        travelers: itineraryData.travelers,
        total_budget: itineraryData.total_budget,
        pace: itineraryData.pace,
        transport_mode: itineraryData.transport_mode,
        optimization_algorithm: itineraryData.optimization_algorithm,
        mapping_provider: itineraryData.mapping_provider,
        total_places_visited: itineraryData.total_places_visited,
        total_travel_distance_km: itineraryData.total_travel_distance_km,
        days: itineraryData.days,
      });
    }

    return res.json({
      success: true,
      itinerary_id: savedDoc ? String(savedDoc._id) : null,
      ...itineraryData,
    });
  } catch (err) {
    console.error("[itinerary/generate]", err);
    return sendError(res, 500, "Failed to generate itinerary.");
  }
});

// ── POST /itinerary/optimize ───────────────────────────────────────────────
itineraryRouter.post("/optimize", async (req, res) => {
  try {
    const { places, duration_days, transport_mode, pace } = req.body || {};
    if (!Array.isArray(places) || places.length === 0) {
      return sendError(res, 400, "places array is required");
    }

    const result = await callMlService("/optimize-itinerary", "POST", {
      places,
      duration_days: Number(duration_days) || 3,
      transport_mode: transport_mode || "car",
    });
    res.json(result);
  } catch (err) {
    console.error("[itinerary/optimize]", err);
    return sendError(res, 500, "Failed to optimize route.");
  }
});

// ── GET /itinerary/:id ─────────────────────────────────────────────────────
itineraryRouter.get("/:id", async (req, res) => {
  try {
    const doc = await ItineraryModel.findById(req.params.id).lean();
    if (!doc) return sendError(res, 404, "Itinerary not found");
    res.json(serializeItinerary(doc));
  } catch (err) {
    console.error("[itinerary/:id]", err);
    return sendError(res, 500, "Failed to load itinerary");
  }
});

// ── PUT /itinerary/:id ─────────────────────────────────────────────────────
itineraryRouter.put("/:id", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const existing = await ItineraryModel.findById(req.params.id);
    if (!existing) return sendError(res, 404, "Itinerary not found");

    if (existing.userId && existing.userId !== userId) {
      return sendError(res, 403, "Forbidden: you do not own this itinerary");
    }

    const { days, total_budget, pace, transport_mode, title } = req.body || {};

    if (days && Array.isArray(days)) {
      existing.days = days;
      existing.total_places_visited = days.reduce(
        (sum: number, d: any) => sum + (d.attractions?.length || 0),
        0
      );
      existing.total_travel_distance_km = days.reduce(
        (sum: number, d: any) => sum + (Number(d.total_travel_km) || 0),
        0
      );
    }
    if (total_budget !== undefined) existing.total_budget = Number(total_budget);
    if (pace) existing.pace = pace;
    if (transport_mode) existing.transport_mode = transport_mode;
    if (title) existing.title = title;

    await existing.save();
    res.json(serializeItinerary(existing));
  } catch (err) {
    console.error("[itinerary/update]", err);
    return sendError(res, 500, "Failed to update itinerary");
  }
});

// ── POST /itinerary/:id/recalculate ────────────────────────────────────────
itineraryRouter.post("/:id/recalculate", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    const existing = await ItineraryModel.findById(req.params.id);
    if (!existing) return sendError(res, 404, "Itinerary not found");

    if (existing.userId && existing.userId !== userId) {
      return sendError(res, 403, "Forbidden: you do not own this itinerary");
    }

    const days = req.body?.days || existing.days;
    const recalcRes = await callMlService("/itinerary/recalculate", "POST", {
      days,
      transport_mode: existing.transport_mode || "car",
      pace: existing.pace || "balanced",
      total_budget: existing.total_budget || 25000,
      travelers: existing.travelers || 2,
    });

    existing.days = recalcRes.days;
    existing.total_travel_distance_km = recalcRes.total_travel_distance_km;
    existing.total_places_visited = recalcRes.total_places_visited;

    await existing.save();
    res.json(serializeItinerary(existing));
  } catch (err) {
    console.error("[itinerary/:id/recalculate]", err);
    return sendError(res, 500, "Failed to recalculate itinerary.");
  }
});

// ── POST /itinerary/:id/regenerate-day ─────────────────────────────────────
itineraryRouter.post("/:id/regenerate-day", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    const existing = await ItineraryModel.findById(req.params.id);
    if (!existing) return sendError(res, 404, "Itinerary not found");

    if (existing.userId && existing.userId !== userId) {
      return sendError(res, 403, "Forbidden: you do not own this itinerary");
    }

    const dayNumber = Number(req.body?.day_number);
    if (!dayNumber || dayNumber < 1 || dayNumber > existing.days.length) {
      return sendError(res, 400, "Invalid day_number");
    }

    const currentDay = existing.days[dayNumber - 1];
    const lockedStops = (currentDay.attractions || []).filter((a) => a.is_locked);
    const lockedIds = new Set(lockedStops.map((s) => s.place_id).filter(Boolean));

    // Get catalog places for this destination excluding currently visited locked stops
    const destTerm = existing.destination.toLowerCase().trim();
    const candidatePlaces = await PlaceModel.find({
      $or: [
        { name: new RegExp(destTerm, "i") },
        { destination: new RegExp(destTerm, "i") },
        { region: new RegExp(destTerm, "i") },
      ],
    }).lean();

    const replacements = candidatePlaces
      .filter((p) => !lockedIds.has(p.id))
      .slice(0, 3)
      .map((p) => ({
        slot: "Afternoon",
        time_slot: "02:00 PM – 04:30 PM",
        place_id: p.id,
        name: p.name,
        category: (p as any).category || (p.tags && p.tags[0]) || "Sightseeing",
        description: p.description,
        lat: p.coordinates?.lat || 20.5937,
        lng: p.coordinates?.lng || 78.9629,
        image: p.image,
        visit_duration_hours: 2.0,
        distance_from_prev_km: 4.5,
        travel_time_minutes: 15,
        estimated_cost: 250.0,
        why_selected: ["Refreshed recommendation for your itinerary"],
        is_locked: false,
      }));

    currentDay.attractions = [...lockedStops, ...replacements];

    // Recalculate route for this day
    const recalcRes = await callMlService("/itinerary/recalculate", "POST", {
      days: existing.days,
      transport_mode: existing.transport_mode || "car",
      pace: existing.pace || "balanced",
      total_budget: existing.total_budget || 25000,
      travelers: existing.travelers || 2,
    });

    existing.days = recalcRes.days;
    existing.total_travel_distance_km = recalcRes.total_travel_distance_km;
    existing.total_places_visited = recalcRes.total_places_visited;

    await existing.save();
    res.json(serializeItinerary(existing));
  } catch (err) {
    console.error("[itinerary/:id/regenerate-day]", err);
    return sendError(res, 500, "Failed to regenerate day");
  }
});

// ── GET /itineraries/me ────────────────────────────────────────────────────
itineraryRouter.get("/user/me", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const docs = await ItineraryModel.find({ userId }).sort({ createdAt: -1 }).lean();
    res.json(docs.map(serializeItinerary));
  } catch (err) {
    console.error("[itineraries/me]", err);
    return sendError(res, 500, "Failed to fetch user itineraries");
  }
});

// ── DELETE /itinerary/:id ──────────────────────────────────────────────────
itineraryRouter.delete("/:id", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const existing = await ItineraryModel.findById(req.params.id);
    if (!existing) return sendError(res, 404, "Itinerary not found");

    if (existing.userId && existing.userId !== userId) {
      return sendError(res, 403, "Forbidden: you do not own this itinerary");
    }

    await ItineraryModel.findByIdAndDelete(req.params.id);
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    console.error("[itinerary/delete]", err);
    return sendError(res, 500, "Failed to delete itinerary");
  }
});
