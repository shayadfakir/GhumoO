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
    const msg = await res.text();
    throw new Error(msg || `Login failed with status ${res.status}`);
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
    const msg = await res.text();
    throw new Error(msg || `Register failed with status ${res.status}`);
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
    throw new Error("Unauthorized. Please login to get recommendations.");
  }
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Failed to fetch recommendations (${res.status})`);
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
  const res = await fetch(url.toString(), {
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
  });
  if (res.status === 401) {
    throw new Error("Unauthorized. Please login to get hotel recommendations.");
  }
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `Failed to fetch hotel recommendations (${res.status})`);
  }
  return (await res.json()) as { query_budget: number; query_style?: string | null; count: number; items: HotelRecommendItem[] };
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
