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
  image?: string;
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
  region: string;
  avg_cost: number;
  popularity: number;
  similarity_score: number;
  budget_fit_score: number;
  combined_score: number;
  image?: string;
};

export async function getMlRecommendations(params: {
  mood: string;
  budget: number;
  tags?: string[];
}): Promise<{ query: string; budget: number; count: number; recommendations: MlRecommendItem[]; source?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/recommend/ml`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({ mood: params.mood, budget: params.budget, tags: params.tags || [] }),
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
    const msg = await parseErrorBody(res, `ML recommendations failed (${res.status})`);
    throw new Error(msg);
  }
  return res.json();
}

// -----------------------------
// Budget Prediction API (via backend proxy → FastAPI)
// -----------------------------
export type BudgetPrediction = {
  predicted_cost: number;
  confidence_low: number;
  confidence_high: number;
  currency: string;
  source?: string; // "model" | "fallback"
  inputs: Record<string, unknown>;
};

export async function predictBudget(params: {
  region: string;
  duration_days: number;
  travelers: number;
  month: number;
  hotel_style: string;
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
  if (res.status === 401) {
    handle401();
    throw new Error("Session expired. Please log in again.");
  }
  if (!res.ok) {
    const msg = await parseErrorBody(res, `Budget prediction failed (${res.status})`);
    throw new Error(msg);
  }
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
