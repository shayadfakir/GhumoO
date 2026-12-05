export const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function toHelpfulNetworkError(err: any) {
  if (err?.name === "AbortError") {
    return "Request timed out. Please try again.";
  }
  const msg = String(err?.message || "");
  if (msg.toLowerCase().includes("failed to fetch") || msg.toLowerCase().includes("networkerror")) {
    return `Cannot reach backend at ${API_BASE}. Start server (and MongoDB) then try again.`;
  }
  return msg || "Network error. Please try again.";
}

/**
 * Parse JSON error body OR fall back to raw text for backward compat.
 * Returns the most user-friendly error string available.
 */
async function parseErrorBody(res: Response, fallback: string): Promise<string> {
  try {
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const body = await res.json();
      return body?.error || body?.message || body?.detail || fallback;
    }
    const text = await res.text();
    return text || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Global 401 event — AppContext listens for this to auto-logout.
 * Fired whenever any API call gets a 401 from the server.
 */
function handle401() {
  clearToken();
  window.dispatchEvent(new CustomEvent("ghumoo:unauthorized"));
}

export async function login(username: string, password: string) {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });
  } catch (err: any) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Login failed (${res.status})`);
    throw new Error(msg);
  }
  return (await res.json()) as { access_token: string; token_type: string; expires_at: string };
}

export async function register(username: string, password: string) {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });
  } catch (err: any) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Register failed (${res.status})`);
    throw new Error(msg);
  }
  return (await res.json()) as { access_token: string; token_type: string; expires_at: string; created: boolean };
}

export function saveToken(token: string) {
  localStorage.setItem("access_token", token);
}

export function getAuthHeader() {
  const t = localStorage.getItem("access_token");
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export function isLoggedIn() {
  const t = localStorage.getItem("access_token");
  return !!t;
}

export function clearToken() {
  localStorage.removeItem("access_token");
}

// -----------------------------
// Catalog API
// -----------------------------
export type PlaceReview = {
  author: string;
  location: string;
  travelerStyle?: string;
  avatar?: string;
  rating: number;
  date: string;
  badge?: string;
  comment: string;
  verified?: boolean;
};

export type CatalogPlace = {
  id: number;
  name: string;
  destination?: string;
  description: string;
  tags: string[];
  popularity: number;
  avgCostPerPerson: number;
  budget: number;
  durationDays: number;
  avg_time_mins: number;
  region?: string;
  state?: string;
  category?: string;
  best_season?: string;
  image?: string;
  image_source?: string;
  history_summary?: string;
  wikipedia_url?: string;
  instagram_spot?: string;
  rating?: number;
  reviewCount?: number;
  aspect_ratings?: {
    scenery: number;
    cultureAndHistory: number;
    safety: number;
    valueForMoney: number;
    localFood: number;
  };
  reviews?: PlaceReview[];
  coordinates?: { lat: number; lng: number } | null;
};

export async function getCatalog(): Promise<CatalogPlace[]> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/catalog`, {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Failed to fetch catalog (${res.status})`);
  }
  return (await res.json()) as CatalogPlace[];
}

// -----------------------------
// Trips API
// -----------------------------
export type TripRecord = {
  id: string;
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  preferences: string[];
  status: "planned" | "booked" | "completed" | "cancelled";
  image?: string;
  createdAt: string;
  updatedAt?: string;
};

export type CreateTripInput = {
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  preferences: string[];
  status?: TripRecord["status"];
  image?: string;
};

export type UpdateTripInput = Partial<CreateTripInput>;

async function tripsRequest(path: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/trips${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
        ...(init?.headers || {}),
      },
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Trips request failed (${res.status})`);
    throw new Error(msg);
  }
  return res;
}

export async function listTrips(): Promise<TripRecord[]> {
  const res = await tripsRequest("");
  return (await res.json()) as TripRecord[];
}

export async function createTrip(input: CreateTripInput): Promise<TripRecord> {
  const res = await tripsRequest("", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return (await res.json()) as TripRecord;
}

export async function updateTripApi(id: string, input: UpdateTripInput): Promise<TripRecord> {
  const res = await tripsRequest(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return (await res.json()) as TripRecord;
}

export async function deleteTripApi(id: string): Promise<void> {
  await tripsRequest(`/${id}`, { method: "DELETE" });
}

// -----------------------------
// Preferences API
// -----------------------------
export type UserPreferences = {
  username: string;
  history_tags: string[];
  hotel_style: string | null;
};

export async function getPreferences(): Promise<UserPreferences> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/preferences`, {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Failed to load preferences (${res.status})`);
    throw new Error(msg);
  }
  return (await res.json()) as UserPreferences;
}

export async function savePreferences(input: {
  history_tags?: string[];
  hotel_style?: string | null;
}): Promise<UserPreferences> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/preferences`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify(input),
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Failed to save preferences (${res.status})`);
    throw new Error(msg);
  }
  return (await res.json()) as UserPreferences;
}

export type RecommendItem = {
  id: number;
  name: string;
  budget: number;
  tags: string[];
  popularity: number;
  description: string;
  avg_time_mins: number;
  score: number;
  matched_tags: string[];
};

export async function getRecommendations(params: { budget: number; mood: string }) {
  const url = new URL(`${API_BASE}/recommend`);
  url.searchParams.set("budget", String(params.budget));
  url.searchParams.set("mood", params.mood);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout
  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      signal: controller.signal,
    });
  } catch (e: any) {
    throw new Error(toHelpfulNetworkError(e));
  } finally {
    clearTimeout(timeout);
  }
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Failed to fetch recommendations (${res.status})`);
    throw new Error(msg);
  }
  return (await res.json()) as { query_budget: number; query_mood: string; count: number; items: RecommendItem[] };
}

// -----------------------------
// Hotels Recommendation API
// -----------------------------
export type HotelRecommendItem = {
  id: number;
  name: string;
  location?: string | null;
  image?: string | null;
  roomType?: string | null;
  avgCostPerNight?: number | null;
  rating?: number | null;
  amenities?: string[] | null;
  score: number;
  matched_style_amenities?: string[] | null;
  history_bonus?: number | null;
};

export async function getHotelRecommendations(params: { budget: number; style?: string }) {
  const url = new URL(`${API_BASE}/recommend-hotels`);
  url.searchParams.set("budget", String(params.budget));
  if (params.style) url.searchParams.set("style", params.style);
  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Failed to fetch hotel recommendations (${res.status})`);
    throw new Error(msg);
  }
  return (await res.json()) as { query_budget: number; query_style?: string | null; count: number; items: HotelRecommendItem[] };
}

// -----------------------------
// ML-powered Recommendations (via backend proxy → FastAPI)
// -----------------------------
export type MlRecommendItem = {
  id: number;
  name: string;
  description: string;
  tags: string[];
  matched_tags?: string[];
  region: string;
  state?: string;
  category?: string;
  best_season?: string;
  avg_cost: number;
  budget?: number;
  popularity: number;
  similarity_score: number;
  budget_fit_score: number;
  combined_score: number;
  lat?: number | null;
  lng?: number | null;
  image?: string;
  why_recommended?: string[];
};

export type MlRecommendResponse = {
  query: string;
  budget: number;
  count: number;
  is_personalized: boolean;
  user_history_count?: number;
  recommendations: MlRecommendItem[];
  source?: string;
};

export async function getMlRecommendations(params: {
  mood: string;
  budget: number;
  tags?: string[];
  top_k?: number;
  region_filter?: string;
}): Promise<MlRecommendResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/recommend/ml`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({
        mood: params.mood,
        budget: params.budget,
        tags: params.tags || [],
        top_k: params.top_k || 10,
        region_filter: params.region_filter,
      }),
      signal: controller.signal,
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  } finally {
    clearTimeout(timeout);
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `ML recommendations failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

export async function getPersonalizedRecommendations(params: {
  mood: string;
  budget: number;
  tags?: string[];
  top_k?: number;
  region_filter?: string;
}): Promise<MlRecommendResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/recommend/personalized`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({
        mood: params.mood,
        budget: params.budget,
        tags: params.tags || [],
        top_k: params.top_k || 10,
        region_filter: params.region_filter,
      }),
      signal: controller.signal,
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  } finally {
    clearTimeout(timeout);
  }
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Personalized recommendations failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

// -----------------------------
// Budget Prediction API (via backend proxy → FastAPI)
// -----------------------------
export type BudgetBreakdown = {
  accommodation: number;
  food: number;
  transportation: number;
  activities: number;
  miscellaneous: number;
};

export type BudgetPrediction = {
  predicted_cost: number;
  confidence_low: number;
  confidence_high: number;
  confidence_margin?: number;
  currency: string;
  model_name?: string;
  r2_score?: number | null;
  mae?: number | null;
  is_synthetic_warning?: boolean;
  source?: string; // "model" | "fallback"
  inputs: Record<string, unknown>;
  breakdown?: BudgetBreakdown;
  per_person_per_day?: number;
  money_saving_tips?: string[];
};
export type DetailedBudgetResponse = BudgetPrediction;

export async function predictBudget(params: {
  region: string;
  duration_days: number;
  travelers: number;
  month: number;
  hotel_style: string;
  transport_mode?: string;
  food_preference?: string;
  group_type?: string;
  num_destinations?: number;
}): Promise<BudgetPrediction> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/predict-budget`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify(params),
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Budget prediction failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

export async function predictBudgetDetailed(params: {
  region: string;
  duration_days: number;
  travelers: number;
  month: number;
  hotel_style: string;
  transport_mode?: string;
  food_preference?: string;
  group_type?: string;
  num_destinations?: number;
}): Promise<BudgetPrediction> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/predict-budget-detailed`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify(params),
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Detailed budget prediction failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

// -----------------------------
// Similar Places API
// -----------------------------
export type SimilarPlace = {
  id: number;
  name: string;
  region: string;
  state?: string;
  category?: string;
  description: string;
  tags: string[];
  avg_cost: number;
  cost?: number;
  popularity: number;
  similarity_score: number;
  lat?: number | null;
  lng?: number | null;
};

export async function getSimilarPlaces(placeId: number): Promise<{ target_place: string; similar_places: SimilarPlace[] }> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/similar-places/${placeId}`, {
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Failed to load similar places (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

// -----------------------------
// Itinerary Optimization API
// -----------------------------
export type ItineraryStop = {
  id?: number | null;
  name: string;
  region?: string | null;
  lat: number;
  lng: number;
  estimated_visit_hours: number;
  distance_from_prev_km: number;
  travel_time_hours: number;
};

export type DayItinerary = {
  day: number;
  places: ItineraryStop[];
  total_travel_km: number;
  total_active_hours: number;
};

export type OptimizedItinerary = {
  total_destinations: number;
  duration_days: number;
  total_travel_km: number;
  itinerary: DayItinerary[];
};

export type ItineraryPlan = OptimizedItinerary;

export async function optimizeItinerary(params: {
  places?: Array<{ id?: number; name: string; region?: string; lat?: number | null; lng?: number | null; tags?: string[] | string }>;
  destination?: string;
  destination_name?: string;
  duration_days: number;
  transport_mode?: string;
}): Promise<OptimizedItinerary> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/optimize-itinerary`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify(params),
    });
  } catch (err: unknown) {
    throw new Error(toHelpfulNetworkError(err));
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Itinerary optimization failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

// -----------------------------
// Intelligent Multi-Day Itinerary Engine
// -----------------------------
export type FullItineraryStop = {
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
};

export type FullDayItinerary = {
  day_number: number;
  title: string;
  attractions: FullItineraryStop[];
  total_travel_km: number;
  total_active_hours: number;
  estimated_transport_cost: number;
  estimated_food_cost: number;
  estimated_stay_cost: number;
  estimated_activities_cost: number;
  total_day_budget: number;
  notes?: string;
};

export type FullItinerary = {
  id?: string;
  itinerary_id?: string;
  userId?: string;
  title?: string;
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
  days: FullDayItinerary[];
};

export async function generateItinerary(params: {
  starting_location?: string;
  destination: string;
  startDate?: string;
  endDate?: string;
  duration_days?: number;
  travelers?: number;
  total_budget?: number;
  travel_interests?: string[];
  preferred_activities?: string[];
  pace?: string;
  transport_mode?: string;
  excluded_places?: string[];
}): Promise<FullItinerary> {
  const res = await fetch(`${API_BASE}/itinerary/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to generate itinerary");
    throw new Error(msg);
  }
  return res.json();
}

export async function getItineraryById(id: string): Promise<FullItinerary> {
  const res = await fetch(`${API_BASE}/itinerary/${id}`, {
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to load itinerary");
    throw new Error(msg);
  }
  return res.json();
}

export async function updateItinerary(id: string, data: Partial<FullItinerary>): Promise<FullItinerary> {
  const res = await fetch(`${API_BASE}/itinerary/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to update itinerary");
    throw new Error(msg);
  }
  return res.json();
}

export async function recalculateItineraryRoute(id: string, days?: FullDayItinerary[]): Promise<FullItinerary> {
  const res = await fetch(`${API_BASE}/itinerary/${id}/recalculate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ days }),
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to recalculate itinerary");
    throw new Error(msg);
  }
  return res.json();
}

export async function regenerateDayItinerary(id: string, day_number: number): Promise<FullItinerary> {
  const res = await fetch(`${API_BASE}/itinerary/${id}/regenerate-day`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify({ day_number }),
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to regenerate day");
    throw new Error(msg);
  }
  return res.json();
}

// -----------------------------
// Model Status & Dataset Stats
// -----------------------------
export async function getMlStatus(): Promise<any> {
  const res = await fetch(`${API_BASE}/ml/status`);
  if (!res.ok) throw new Error("ML service unavailable");
  return res.json();
}

export async function getMlDatasetStats(): Promise<any> {
  const res = await fetch(`${API_BASE}/ml/datasets/statistics`);
  if (!res.ok) throw new Error("Dataset stats unavailable");
  return res.json();
}

// -----------------------------
// User Interaction Tracking (Real Personalization)
// -----------------------------
export async function recordInteraction(input: {
  action: "destination_view" | "destination_save" | "recommendation_click" | "recommendation_feedback" | "trip_create" | "trip_complete";
  placeId?: number;
  placeName?: string;
  destination?: string;
  category?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}): Promise<{ success: boolean; id?: string }> {
  if (!isLoggedIn()) return { success: false };
  try {
    const res = await fetch(`${API_BASE}/interactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify(input),
    });
    if (!res.ok) return { success: false };
    return res.json();
  } catch {
    return { success: false };
  }
}

export async function submitRecommendationFeedback(input: {
  placeId: number;
  placeName: string;
  feedback: "helpful" | "not_helpful";
  rating?: number;
  comment?: string;
}): Promise<{ success: boolean }> {
  return recordInteraction({
    action: "recommendation_feedback",
    placeId: input.placeId,
    placeName: input.placeName,
    metadata: {
      feedback: input.feedback,
      rating: input.rating || (input.feedback === "helpful" ? 5 : 2),
      comment: input.comment || "",
    },
  });
}

export async function getUserInteractions(): Promise<{
  userId: string;
  total_interactions: number;
  view_count: number;
  save_count: number;
  completed_trips_count: number;
  saved_places: Array<{ placeId?: number; placeName?: string; savedAt: string }>;
  recent_activity: Array<{ action: string; placeName?: string; destination?: string; timestamp: string }>;
}> {
  const res = await fetch(`${API_BASE}/interactions/me`, {
    headers: { ...getAuthHeader() },
  });
  if (res.status === 401) {
    handle401();
    throw new Error("Unauthorized");
  }
  if (!res.ok) throw new Error("Failed to load interactions");
  return res.json();
}

// -----------------------------
// User Photos API
// -----------------------------
export type UserPhoto = {
  id: number;
  url: string;
  caption?: string | null;
  location?: string | null;
  hashtags?: string[] | null;
  submit_to_ig: boolean;
  consent: boolean;
  status: string; // draft|submitted|approved|published
  created_at: string;
};

export async function listMyPhotos(): Promise<UserPhoto[]> {
  const res = await fetch(`${API_BASE}/photos/me`, {
    headers: {
      ...getAuthHeader(),
    },
  });
  if (res.status === 401) throw new Error("Unauthorized. Please login.");
  if (!res.ok) throw new Error(`Failed to load photos (${res.status})`);
  return (await res.json()) as UserPhoto[];
}

export async function uploadPhoto(input: {
  file: File;
  caption?: string;
  location?: string;
  hashtags?: string; // comma-separated
  submit_to_ig?: boolean;
  consent: boolean;
}): Promise<UserPhoto> {
  const fd = new FormData();
  fd.append("file", input.file);
  if (input.caption) fd.append("caption", input.caption);
  if (input.location) fd.append("location", input.location);
  if (input.hashtags) fd.append("hashtags", input.hashtags);
  fd.append("submit_to_ig", String(!!input.submit_to_ig));
  fd.append("consent", String(!!input.consent));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000); // 45s timeout
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/photos`, {
      method: "POST",
      headers: {
        ...getAuthHeader(),
      },
      body: fd,
      signal: controller.signal,
    });
  } catch (e: any) {
    if (e?.name === "AbortError") {
      throw new Error("Upload timed out. Please try a smaller image or check your connection.");
    }
    throw new Error(toHelpfulNetworkError(e));
  } finally {
    clearTimeout(timeout);
  }
  if (res.status === 401) throw new Error("Unauthorized. Please login.");
  if (!res.ok) throw new Error((await res.text()) || "Upload failed");
  return (await res.json()) as UserPhoto;
}

// -----------------------------
// Conversational AI Assistant API
// -----------------------------
export type ChatMessageItem = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  structuredType?: "none" | "destinations" | "budget" | "itinerary" | "confirmation";
  structuredData?: any;
  timestamp: string;
};

export type ChatResponse = {
  sessionId: string;
  reply: string;
  structuredType: "none" | "destinations" | "budget" | "itinerary" | "confirmation";
  structuredData?: any;
  suggestedQuestions: string[];
  slots: Record<string, any>;
  messages: ChatMessageItem[];
};

export async function sendChatMessage(input: {
  message: string;
  sessionId?: string;
}): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat/message`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to send chat message");
    throw new Error(msg);
  }
  return res.json();
}

export async function getChatHistory(sessionId: string): Promise<{
  sessionId: string;
  messages: ChatMessageItem[];
  slots: Record<string, any>;
}> {
  const res = await fetch(`${API_BASE}/chat/history/${encodeURIComponent(sessionId)}`, {
    headers: { ...getAuthHeader() },
  });
  if (!res.ok) throw new Error("Failed to load chat history");
  return res.json();
}

export async function clearChatHistory(sessionId: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_BASE}/chat/history/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
    headers: { ...getAuthHeader() },
  });
  if (!res.ok) throw new Error("Failed to clear chat history");
  return res.json();
}

export interface CuratedCircuit {
  id: string;
  title: string;
  subtitle: string;
  duration_days: number;
  best_season: string;
  estimated_budget_inr: number;
  rating: number;
  difficulty: string;
  hero_image: string;
  tags: string[];
  destinations: string[];
  highlights: string[];
  itinerary: Array<{
    day: number;
    title: string;
    stay: string;
    activities: string[];
  }>;
}

export async function getCircuits(): Promise<CuratedCircuit[]> {
  const res = await fetch(`${API_BASE}/circuits`);
  if (!res.ok) throw new Error("Failed to load curated circuits");
  return res.json();
}

// -----------------------------
// End-to-End Source-to-Destination Guide & Reviews API
// -----------------------------
export type SourceHub = {
  city: string;
  state: string;
  airportCode: string;
  airportName: string;
  railStation: string;
  railCode: string;
  lat: number;
  lng: number;
};

export type DestinationTravelGuide = {
  query: {
    sourceCity: string;
    destination: string;
    region: string;
    coordinates: { lat: number; lng: number };
  };
  placeOverview: {
    id: number;
    name: string;
    destination: string;
    region: string;
    description: string;
    historySummary: string;
    wikipediaUrl: string;
    image: string;
    tags: string[];
    rating: number;
    reviewCount: number;
    avgCostPerPerson: number;
    instagramSpot: string;
    reviews: PlaceReview[];
  };
  sourceToDestination: {
    sourceHub: SourceHub;
    aerialDistanceKm: number;
    estimatedRoadKm: number;
    isIslandDestination: boolean;
    modes: Array<{
      mode: string;
      icon: string;
      recommended: boolean;
      title: string;
      duration: string;
      estimatedFareInr: string;
      arrivalStep: string;
    }>;
    doorToDoorChecklist: string[];
  };
  historyAndHeritage: {
    era: string;
    dynasties: string[];
    unescoStatus: string;
    architecturalStyle: string;
    story: string;
    wikiExtract: string;
    timeline: Array<{ period: string; milestone: string }>;
  };
  allYearCalendar: {
    bestWindow: string;
    climateType: string;
    annualRainfallMm: string;
    tempMinMaxC: string;
    monsoonRisk: string;
    festivals: Array<{ month: string; name: string; significance: string }>;
    packingChecklist: string[];
    months: Array<{
      monthNumber: number;
      month: string;
      short: string;
      status: string;
      tempRange: string;
      crowd: string;
      priceIndex: string;
      highlight: string;
      isBestWindow: boolean;
      generalBestWindow: string;
    }>;
  };
  localInsiderGuide: {
    mustTryFoods: Array<{ dish: string; whereToTry: string; type: string }>;
    localTransitRates: string;
    permitsAndTickets: string;
    scamPreventionAndEtiquette: string[];
    hiddenGems: string[];
    emergencyHelpline: string;
  };
  documentariesAndVideos: {
    documentaries: Array<{ title: string; network: string; focus: string; watchSearchUrl: string }>;
    cinemaAndBooks: Array<{ title: string; creator: string; note: string }>;
    youtubeGuides: Array<{
      category: string;
      title: string;
      channelHint: string;
      durationTag: string;
      url: string;
    }>;
  };
  nearbyAttractions: Array<{
    id: number;
    name: string;
    region: string;
    image?: string;
    avgCostPerPerson: number;
    distanceKm: number;
  }>;
};

export async function getSourceHubs(): Promise<SourceHub[]> {
  const res = await fetch(`${API_BASE}/guide/hubs`);
  if (!res.ok) throw new Error("Failed to load source hubs");
  return res.json();
}

export async function getDestinationGuide(params: {
  destination: string;
  source?: string;
}): Promise<DestinationTravelGuide> {
  const url = new URL(`${API_BASE}/guide/destination`);
  url.searchParams.set("destination", params.destination);
  if (params.source) url.searchParams.set("source", params.source);
  const res = await fetch(url.toString());
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to load travel guide");
    throw new Error(msg);
  }
  return res.json();
}

export async function submitPlaceReview(
  placeId: number,
  input: {
    author: string;
    location?: string;
    travelerStyle?: string;
    rating: number;
    comment: string;
  }
): Promise<{ success: boolean; review: PlaceReview; place: CatalogPlace }> {
  const res = await fetch(`${API_BASE}/places/${placeId}/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeader() },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const msg = await parseErrorBody(res, "Failed to submit review");
    throw new Error(msg);
  }
  return res.json();
}

