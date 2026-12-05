import mongoose from "mongoose";

export interface ItineraryStopDoc {
  slot: string;
  time_slot: string;
  place_id?: number;
  name: string;
  category?: string;
  description?: string;
  lat: number;
  lng: number;
  image?: string;
  visit_duration_hours: number;
  distance_from_prev_km: number;
  travel_time_minutes: number;
  estimated_cost: number;
  why_selected?: string[];
  is_locked?: boolean;
}

export interface DayItineraryDoc {
  day_number: number;
  title: string;
  attractions: ItineraryStopDoc[];
  total_travel_km: number;
  total_active_hours: number;
  estimated_transport_cost: number;
  estimated_food_cost: number;
  estimated_stay_cost: number;
  estimated_activities_cost: number;
  total_day_budget: number;
  notes?: string;
}

export interface ItineraryDoc {
  userId?: string;
  title: string;
  starting_location: string;
  destination: string;
  startDate?: string;
  endDate?: string;
  duration_days: number;
  travelers: number;
  total_budget: number;
  pace: string;
  transport_mode: string;
  optimization_algorithm: string;
  mapping_provider: string;
  total_places_visited: number;
  total_travel_distance_km: number;
  days: DayItineraryDoc[];
  createdAt: Date;
  updatedAt: Date;
}

const itineraryStopSchema = new mongoose.Schema<ItineraryStopDoc>(
  {
    slot: { type: String, default: "Morning" },
    time_slot: { type: String, default: "" },
    place_id: { type: Number },
    name: { type: String, required: true },
    category: { type: String, default: "Sightseeing" },
    description: { type: String, default: "" },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    image: { type: String, default: null },
    visit_duration_hours: { type: Number, default: 2.0 },
    distance_from_prev_km: { type: Number, default: 0.0 },
    travel_time_minutes: { type: Number, default: 0 },
    estimated_cost: { type: Number, default: 0.0 },
    why_selected: { type: [String], default: [] },
    is_locked: { type: Boolean, default: false },
  },
  { _id: false }
);

const dayItinerarySchema = new mongoose.Schema<DayItineraryDoc>(
  {
    day_number: { type: Number, required: true },
    title: { type: String, default: "" },
    attractions: { type: [itineraryStopSchema], default: [] },
    total_travel_km: { type: Number, default: 0.0 },
    total_active_hours: { type: Number, default: 0.0 },
    estimated_transport_cost: { type: Number, default: 0.0 },
    estimated_food_cost: { type: Number, default: 0.0 },
    estimated_stay_cost: { type: Number, default: 0.0 },
    estimated_activities_cost: { type: Number, default: 0.0 },
    total_day_budget: { type: Number, default: 0.0 },
    notes: { type: String, default: "" },
  },
  { _id: false }
);

const itinerarySchema = new mongoose.Schema<ItineraryDoc>(
  {
    userId: { type: String, index: true },
    title: { type: String, required: true },
    starting_location: { type: String, default: "Mumbai" },
    destination: { type: String, required: true, index: true },
    startDate: { type: String },
    endDate: { type: String },
    duration_days: { type: Number, default: 3 },
    travelers: { type: Number, default: 2 },
    total_budget: { type: Number, default: 25000 },
    pace: { type: String, default: "balanced" },
    transport_mode: { type: String, default: "car" },
    optimization_algorithm: { type: String, default: "Google OR-Tools TSP" },
    mapping_provider: { type: String, default: "OpenStreetMap / Leaflet" },
    total_places_visited: { type: Number, default: 0 },
    total_travel_distance_km: { type: Number, default: 0.0 },
    days: { type: [dayItinerarySchema], default: [] },
  },
  { timestamps: true }
);

itinerarySchema.index({ userId: 1, createdAt: -1 });

export const ItineraryModel =
  (mongoose.models.Itinerary as mongoose.Model<ItineraryDoc>) ||
  mongoose.model<ItineraryDoc>("Itinerary", itinerarySchema);
