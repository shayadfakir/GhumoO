import { Router, type Response } from "express";
import mongoose from "mongoose";

import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { InteractionModel } from "../models/Interaction.js";
import { TripModel, type TripStatus } from "../models/Trip.js";

export const tripsRouter = Router();
const MEMORY_TRIPS = new Map<string, any[]>();

const VALID_STATUSES: TripStatus[] = ["planned", "booked", "completed", "cancelled"];

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
}

function serializeTrip(doc: {
  _id: unknown;
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  preferences: string[];
  status: TripStatus;
  image?: string;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: String(doc._id),
    userId: doc.userId,
    destination: doc.destination,
    startDate: doc.startDate,
    endDate: doc.endDate,
    travelers: doc.travelers,
    budget: doc.budget,
    preferences: doc.preferences || [],
    status: doc.status,
    image: doc.image || "",
    createdAt: doc.createdAt?.toISOString() || new Date().toISOString(),
    updatedAt: doc.updatedAt?.toISOString(),
  };
}

// ── GET /trips ─────────────────────────────────────────────────────────────
tripsRouter.get("/", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    if (mongoose.connection.readyState !== 1) {
      return res.json(MEMORY_TRIPS.get(userId) || []);
    }

    const trips = await TripModel.find({ userId }).sort({ createdAt: -1 }).lean();
    res.json(trips.map(serializeTrip));
  } catch (err) {
    console.error("[trips GET /]", err);
    return sendError(res, 500, "Failed to load trips.");
  }
});

// ── POST /trips ────────────────────────────────────────────────────────────
tripsRouter.post("/", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const destination = String(req.body?.destination || "").trim();
    if (!destination) return sendError(res, 400, "destination is required");

    const startDate = String(req.body?.startDate || "").trim();
    const endDate = String(req.body?.endDate || "").trim();
    if (!startDate || !endDate)
      return sendError(res, 400, "startDate and endDate are required");

    const status = String(req.body?.status || "planned") as TripStatus;
    if (!VALID_STATUSES.includes(status))
      return sendError(res, 400, "Invalid status value");

    const preferences = Array.isArray(req.body?.preferences)
      ? req.body.preferences.map((p: unknown) => String(p))
      : [];

    if (mongoose.connection.readyState !== 1) {
      const memTrip = {
        id: `trip_${Date.now()}`,
        userId,
        destination,
        startDate,
        endDate,
        travelers: Math.max(1, Number(req.body?.travelers) || 1),
        budget: Math.max(0, Number(req.body?.budget) || 0),
        preferences,
        status,
        image: req.body?.image ? String(req.body.image) : "",
        createdAt: new Date().toISOString(),
      };
      const cur = MEMORY_TRIPS.get(userId) || [];
      MEMORY_TRIPS.set(userId, [memTrip, ...cur]);
      return res.status(201).json(memTrip);
    }

    const saved = await TripModel.create({
      userId,
      destination,
      startDate,
      endDate,
      travelers: Math.max(1, Number(req.body?.travelers) || 1),
      budget: Math.max(0, Number(req.body?.budget) || 0),
      preferences,
      status,
      image: req.body?.image ? String(req.body.image) : "",
    });

    // Record interaction in background
    InteractionModel.create({
      userId,
      action: "trip_create",
      destination,
      tags: preferences,
      metadata: { tripId: String(saved._id), budget: saved.budget, travelers: saved.travelers },
    }).catch((e) => console.warn("[interactions trip_create]", e));

    res.status(201).json(serializeTrip(saved.toObject()));
  } catch (err) {
    console.error("[trips POST /]", err);
    return sendError(res, 500, "Failed to create trip.");
  }
});

// ── PUT /trips/:id ─────────────────────────────────────────────────────────
tripsRouter.put("/:id", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const update: Record<string, unknown> = {};
    if (req.body?.destination !== undefined) update.destination = String(req.body.destination);
    if (req.body?.startDate !== undefined) update.startDate = String(req.body.startDate);
    if (req.body?.endDate !== undefined) update.endDate = String(req.body.endDate);
    if (req.body?.travelers !== undefined)
      update.travelers = Math.max(1, Number(req.body.travelers));
    if (req.body?.budget !== undefined) update.budget = Math.max(0, Number(req.body.budget));
    if (req.body?.preferences !== undefined) {
      update.preferences = Array.isArray(req.body.preferences)
        ? req.body.preferences.map((p: unknown) => String(p))
        : [];
    }
    if (req.body?.status !== undefined) {
      const status = String(req.body.status) as TripStatus;
      if (!VALID_STATUSES.includes(status)) return sendError(res, 400, "Invalid status value");
      update.status = status;
    }
    if (req.body?.image !== undefined) update.image = String(req.body.image);

    const updated = await TripModel.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: update },
      { new: true }
    ).lean();

    if (!updated) return sendError(res, 404, "Trip not found");

    if (req.body?.status === "completed") {
      InteractionModel.create({
        userId,
        action: "trip_complete",
        destination: updated.destination,
        tags: updated.preferences,
        metadata: { tripId: String(updated._id) },
      }).catch((e) => console.warn("[interactions trip_complete]", e));
    }

    res.json(serializeTrip(updated));
  } catch (err) {
    console.error("[trips PUT /:id]", err);
    return sendError(res, 500, "Failed to update trip.");
  }
});

// ── DELETE /trips/:id ──────────────────────────────────────────────────────
tripsRouter.delete("/:id", requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user?.username;
    if (!userId) return sendError(res, 401, "Unauthorized");

    const deleted = await TripModel.findOneAndDelete({ _id: req.params.id, userId }).lean();
    if (!deleted) return sendError(res, 404, "Trip not found");
    res.json({ ok: true, id: String(deleted._id) });
  } catch (err) {
    console.error("[trips DELETE /:id]", err);
    return sendError(res, 500, "Failed to delete trip.");
  }
});
