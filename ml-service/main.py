"""
GhumoO ML Microservice v2.0
===========================
FastAPI microservice for India travel recommendations, budget prediction,
similar destination search, and day-wise itinerary optimization.

Endpoints:
  GET  /health
  GET  /models/status
  GET  /datasets/statistics
  POST /recommend
  POST /recommend-personalized
  POST /predict-budget
  POST /predict-budget-detailed
  GET  /similar-places/{place_id}
  POST /optimize-itinerary
"""

from __future__ import annotations

import json
import logging
import math
import os
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sklearn.metrics.pairwise import cosine_similarity
from itinerary_optimizer import build_full_itinerary, recalculate_itinerary

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("ghumoo-ml")

ROOT = Path(__file__).resolve().parent
MODELS_DIR = ROOT / "models"
DATA_DIR = ROOT / "data"

# ---------------------------------------------------------------------------
# Global In-Memory Model Cache (Loaded Once at Startup)
# ---------------------------------------------------------------------------
class ModelRegistry:
    def __init__(self):
        self.recommender_places: Optional[pd.DataFrame] = None
        self.recommender_vectorizer: Any = None
        self.recommender_place_vectors: Any = None
        self.recommender_svd: Any = None
        self.recommender_semantic_vectors: Any = None
        self.recommender_meta: dict[str, Any] = {}

        self.budget_pipeline: Any = None
        self.budget_breakdown_pipeline: Any = None
        self.budget_meta: dict[str, Any] = {}

        self.loaded_at: Optional[str] = None

    def load_all(self):
        logger.info("Loading ML models from %s...", MODELS_DIR)
        # 1. Recommender artifacts
        rp_path = MODELS_DIR / "recommender_places.joblib"
        rv_path = MODELS_DIR / "recommender_vectorizer.joblib"
        rpv_path = MODELS_DIR / "recommender_place_vectors.joblib"
        rsvd_path = MODELS_DIR / "recommender_svd.joblib"
        rsem_path = MODELS_DIR / "recommender_semantic_vectors.joblib"
        rmeta_path = MODELS_DIR / "recommender_metadata.json"

        if rp_path.exists() and rv_path.exists() and rpv_path.exists():
            self.recommender_places = joblib.load(rp_path)
            self.recommender_vectorizer = joblib.load(rv_path)
            self.recommender_place_vectors = joblib.load(rpv_path)
            if rsvd_path.exists() and rsem_path.exists():
                self.recommender_svd = joblib.load(rsvd_path)
                self.recommender_semantic_vectors = joblib.load(rsem_path)
            if rmeta_path.exists():
                with open(rmeta_path, "r", encoding="utf-8") as f:
                    self.recommender_meta = json.load(f)
            logger.info("✓ Recommender loaded (%d places indexed)", len(self.recommender_places))
        else:
            logger.warning("⚠ Recommender model files missing in %s", MODELS_DIR)

        # 2. Budget model artifacts
        bm_path = MODELS_DIR / "budget_model.joblib"
        bbd_path = MODELS_DIR / "budget_breakdown_model.joblib"
        bmeta_path = MODELS_DIR / "budget_meta.joblib"

        if bm_path.exists():
            self.budget_pipeline = joblib.load(bm_path)
            if bbd_path.exists():
                self.budget_breakdown_pipeline = joblib.load(bbd_path)
            if bmeta_path.exists():
                self.budget_meta = joblib.load(bmeta_path)
            logger.info("✓ Budget model loaded (Model: %s, R²: %s)",
                        self.budget_meta.get("model_name", "Unknown"),
                        self.budget_meta.get("r2", "N/A"))
        else:
            logger.warning("⚠ Budget model missing in %s", MODELS_DIR)

        self.loaded_at = datetime.utcnow().isoformat()

registry = ModelRegistry()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load models once into memory
    registry.load_all()
    yield
    # Shutdown
    logger.info("ML Microservice shutting down.")


app = FastAPI(
    title="GhumoO ML Travel Intelligence Service",
    description="Production-grade ML engine for India travel planning, budgeting and itinerary routing.",
    version="2.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
_default_origins = [
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
_backend_url = os.environ.get("BACKEND_URL", "").strip()
if _backend_url:
    _default_origins.append(_backend_url)

_cors_env = os.environ.get("CORS_ORIGINS", "").strip()
_allowed_origins = [o.strip() for o in _cors_env.split(",") if o.strip()] if _cors_env else _default_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Pydantic Request / Response Schemas
# ---------------------------------------------------------------------------
class RecommendRequest(BaseModel):
    mood: str = Field(..., min_length=1, max_length=500, examples=["adventure mountains trekking"])
    budget: float = Field(..., gt=0, examples=[15000])
    tags: list[str] = Field(default_factory=list, examples=[["nature", "trek"]])
    top_k: int = Field(default=10, ge=1, le=50)
    region_filter: Optional[str] = Field(default=None, examples=["Himachal Pradesh"])

    @field_validator("mood")
    @classmethod
    def validate_mood_not_blank(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("mood cannot be empty or only whitespace")
        return v.strip()


class PersonalizedRecommendRequest(BaseModel):
    mood: str = Field(..., min_length=1, max_length=500)
    budget: float = Field(..., gt=0)
    tags: list[str] = Field(default_factory=list)
    user_history_tags: list[str] = Field(default_factory=list)
    liked_place_ids: list[int] = Field(default_factory=list)
    visited_destinations: list[str] = Field(default_factory=list)
    top_k: int = Field(default=10, ge=1, le=50)
    region_filter: Optional[str] = None

    @field_validator("mood")
    @classmethod
    def validate_mood_not_blank(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("mood cannot be empty or only whitespace")
        return v.strip()


class RecommendedPlace(BaseModel):
    id: int
    name: str
    description: str
    tags: list[str]
    region: str
    avg_cost: float
    popularity: int
    similarity_score: float
    budget_fit_score: float
    combined_score: float
    lat: Optional[float] = None
    lng: Optional[float] = None
    image: Optional[str] = None
    why_recommended: list[str] = Field(default_factory=list)


class RecommendResponse(BaseModel):
    query: str
    budget: float
    count: int
    is_personalized: bool
    recommendations: list[RecommendedPlace]


class PredictBudgetRequest(BaseModel):
    region: str = Field(..., examples=["Rajasthan"])
    duration_days: int = Field(..., ge=1, le=90, examples=[5])
    travelers: int = Field(..., ge=1, le=20, examples=[2])
    month: Any = Field(..., examples=[10])
    hotel_style: str = Field(default="standard", examples=["standard"])
    transport_mode: Optional[str] = Field(default="train", examples=["train"])
    food_preference: Optional[str] = Field(default="mixed", examples=["mixed"])
    group_type: Optional[str] = Field(default="couple", examples=["couple"])
    num_destinations: Optional[int] = Field(default=2, ge=1, le=10)
    avg_place_cost: Optional[float] = None

    @field_validator("month")
    @classmethod
    def validate_and_convert_month(cls, v: Any) -> int:
        if isinstance(v, int):
            if 1 <= v <= 12:
                return v
            raise ValueError("month integer must be between 1 and 12")
        if isinstance(v, str):
            clean = v.strip().lower()
            month_map = {
                "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
                "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
                "january": 1, "february": 2, "march": 3, "april": 4, "may": 5,
                "june": 6, "july": 7, "august": 8, "september": 9, "october": 10,
                "november": 11, "december": 12
            }
            if clean in month_map:
                return month_map[clean]
            if clean.isdigit():
                val = int(clean)
                if 1 <= val <= 12:
                    return val
        raise ValueError(f"Invalid month: {v}. Must be 1-12 or month name (e.g. 'Nov', 'Dec')")


class BudgetBreakdown(BaseModel):
    accommodation: float
    food: float
    transportation: float
    activities: float
    miscellaneous: float


class PredictBudgetResponse(BaseModel):
    model_config = {"protected_namespaces": ()}
    predicted_cost: float
    confidence_low: float
    confidence_high: float
    confidence_margin: float
    currency: str = "INR"
    model_name: str
    r2_score: Optional[float]
    mae: Optional[float]
    is_synthetic_warning: bool = True
    inputs: dict[str, Any]


class DetailedBudgetResponse(PredictBudgetResponse):
    breakdown: BudgetBreakdown
    per_person_per_day: float
    money_saving_tips: list[str]


class ItineraryStop(BaseModel):
    id: Optional[int] = None
    name: str
    region: Optional[str] = None
    lat: float
    lng: float
    estimated_visit_hours: float
    distance_from_prev_km: float
    travel_time_hours: float


class DayItinerary(BaseModel):
    day: int
    places: list[ItineraryStop]
    total_travel_km: float
    total_active_hours: float


class OptimizeItineraryRequest(BaseModel):
    places: list[dict[str, Any]] = Field(..., min_length=1)
    duration_days: int = Field(default=3, ge=1, le=30)
    transport_mode: str = Field(default="road", examples=["road", "train", "flight"])


class OptimizeItineraryResponse(BaseModel):
    total_destinations: int
    duration_days: int
    total_travel_km: float
    itinerary: list[DayItinerary]


class GenerateItineraryRequest(BaseModel):
    starting_location: str = "Mumbai"
    destination: str
    duration_days: int = Field(default=3, ge=1, le=30)
    travelers: int = Field(default=2, ge=1, le=20)
    total_budget: float = Field(default=25000.0, ge=0)
    travel_interests: list[str] = Field(default_factory=list)
    preferred_activities: list[str] = Field(default_factory=list)
    pace: str = Field(default="balanced", examples=["relaxed", "balanced", "packed"])
    transport_mode: str = Field(default="car", examples=["car", "flight", "train", "bus"])
    excluded_places: list[str] = Field(default_factory=list)
    candidate_places: list[dict[str, Any]] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Helper Functions
# ---------------------------------------------------------------------------
def _parse_tags(raw: Any) -> list[str]:
    if not raw or (isinstance(raw, float) and np.isnan(raw)):
        return []
    return [t.strip().lower() for t in str(raw).replace("|", ",").split(",") if t.strip()]


def _budget_fit(cost: float, budget: float) -> float:
    if budget <= 0:
        return 0.5
    diff = abs(cost - budget)
    return float(max(0.0, 1.0 - diff / budget))


def _generate_reasons(
    place: dict[str, Any],
    query_terms: set[str],
    user_budget: float,
    user_history_tags: set[str],
) -> list[str]:
    reasons: list[str] = []
    place_tags = set(_parse_tags(place.get("tags", "")))

    # 1. Matching interest tags from query
    matched_query = place_tags.intersection(query_terms)
    if matched_query:
        reasons.append(f"Matches your interest in {', '.join(list(matched_query)[:2])}")

    # 2. Historical preference matches
    if user_history_tags:
        matched_history = place_tags.intersection(user_history_tags)
        if matched_history:
            reasons.append(f"Aligns with your saved profile interest: {', '.join(list(matched_history)[:2])}")

    # 3. Budget fit
    avg_cost = float(place.get("avg_cost", 0))
    if avg_cost > 0:
        if avg_cost <= user_budget:
            reasons.append(f"Comfortably within your ₹{int(user_budget):,} budget (est. ₹{int(avg_cost):,})")
        elif avg_cost <= user_budget * 1.2:
            reasons.append(f"Close to budget (est. ₹{int(avg_cost):,})")

    # 4. Popularity
    pop = int(place.get("popularity", 50))
    if pop >= 88:
        reasons.append(f"Top-rated destination ({pop}% traveler rating)")

    if not reasons:
        reasons.append(f"Popular destination in {place.get('region', 'India')}")

    return reasons


def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0  # Earth radius in km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2.0) ** 2
    return 2.0 * R * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def _estimate_visit_hours(tags: list[str]) -> float:
    t_str = " ".join(tags).lower()
    if any(k in t_str for k in ["trek", "wildlife", "safari"]):
        return 5.0
    if any(k in t_str for k in ["beach", "island"]):
        return 4.0
    if any(k in t_str for k in ["fort", "palace", "caves"]):
        return 3.0
    if any(k in t_str for k in ["temple", "museum", "spiritual"]):
        return 2.0
    return 2.5


# ---------------------------------------------------------------------------
# API Routes
# ---------------------------------------------------------------------------
@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "recommender_loaded": registry.recommender_places is not None,
        "budget_model_loaded": registry.budget_pipeline is not None,
        "indexed_places": len(registry.recommender_places) if registry.recommender_places is not None else 0,
        "loaded_at": registry.loaded_at,
    }


@app.get("/models/status")
def models_status() -> dict[str, Any]:
    return {
        "recommender": {
            "status": "ready" if registry.recommender_places is not None else "not_loaded",
            "mode": registry.recommender_meta.get("algorithm", registry.recommender_meta.get("mode", "Hybrid TF-IDF + Semantic LSA")),
            "places_indexed": len(registry.recommender_places) if registry.recommender_places is not None else 0,
            "vocabulary_size": registry.recommender_meta.get("vocabulary_size"),
            "semantic_dimensions": registry.recommender_meta.get("semantic_dimensions"),
            "training_date": registry.recommender_meta.get("trained_at", registry.recommender_meta.get("training_date")),
        },
        "budget_model": {
            "status": "ready" if registry.budget_pipeline is not None else "not_loaded",
            "model_name": registry.budget_meta.get("model_name", "GhumoOEnsemble"),
            "mae": registry.budget_meta.get("mae"),
            "rmse": registry.budget_meta.get("rmse"),
            "r2_score": registry.budget_meta.get("r2"),
            "cv_r2_mean": registry.budget_meta.get("cv_r2_mean"),
            "breakdown_r2": registry.budget_meta.get("breakdown_r2"),
            "confidence_margin_p80": registry.budget_meta.get("confidence_margin"),
            "features_used": registry.budget_meta.get("features_used", []),
            "feature_importances": registry.budget_meta.get("feature_importances", []),
            "all_model_evaluations": registry.budget_meta.get("all_model_evaluations", {}),
            "training_date": registry.budget_meta.get("training_date"),
            "data_note": registry.budget_meta.get("data_note", "Benchmarked multi-model ensemble on 5,000 multi-factor travel profiles"),
        },
    }


@app.get("/datasets/statistics")
def datasets_statistics() -> dict[str, Any]:
    places_df = registry.recommender_places
    if places_df is None:
        raise HTTPException(status_code=503, detail="Places dataset not loaded")

    state_counts = places_df["region"].value_counts().to_dict()
    all_tags = []
    for tags in places_df["tags"].dropna():
        all_tags.extend(_parse_tags(tags))

    tag_series = pd.Series(all_tags).value_counts().head(15).to_dict()

    cost_stats = {
        "min": float(places_df["avg_cost"].min()),
        "max": float(places_df["avg_cost"].max()),
        "mean": round(float(places_df["avg_cost"].mean()), 2),
        "median": round(float(places_df["avg_cost"].median()), 2),
    }

    return {
        "total_destinations": len(places_df),
        "states_covered_count": len(state_counts),
        "state_distribution": state_counts,
        "top_categories": tag_series,
        "cost_statistics_inr": cost_stats,
        "has_coordinates_count": int(places_df[["lat", "lng"]].notna().all(axis=1).sum())
        if "lat" in places_df.columns and "lng" in places_df.columns else 0,
        "freshness": "2026-11-21",
    }


@app.post("/recommend", response_model=RecommendResponse)
def recommend(body: RecommendRequest) -> RecommendResponse:
    if registry.recommender_places is None or registry.recommender_vectorizer is None:
        raise HTTPException(status_code=503, detail="Recommender model not loaded.")

    query_str = f"{body.mood.strip().lower()} {' '.join(body.tags).strip().lower()}".strip()
    query_terms = set(query_str.replace("|", " ").replace(",", " ").split())

    # Filter places by region if provided
    df = registry.recommender_places.copy()
    if body.region_filter:
        df_filtered = df[df["region"].str.lower() == body.region_filter.lower()]
        if not df_filtered.empty:
            indices = df_filtered.index.tolist()
        else:
            indices = df.index.tolist()
    else:
        indices = df.index.tolist()

    # Compute TF-IDF cosine similarity
    query_vec = registry.recommender_vectorizer.transform([query_str])
    subset_vectors = registry.recommender_place_vectors[indices]
    lex_sims = cosine_similarity(query_vec, subset_vectors).flatten()
    if registry.recommender_svd is not None and registry.recommender_semantic_vectors is not None:
        from sklearn.preprocessing import normalize
        q_sem = normalize(registry.recommender_svd.transform(query_vec), norm="l2")
        sub_sem = registry.recommender_semantic_vectors[indices]
        sem_sims = np.clip(cosine_similarity(q_sem, sub_sem).flatten(), 0.0, 1.0)
        sims = (0.55 * lex_sims) + (0.45 * sem_sims)
    else:
        sims = lex_sims
    max_sim = float(sims.max()) if sims.size > 0 and sims.max() > 0 else 1.0

    results: list[RecommendedPlace] = []
    for i, orig_idx in enumerate(indices):
        row = df.loc[orig_idx]
        avg_cost = float(row.get("avg_cost", 0))
        sim = float(sims[i]) / max_sim
        b_fit = _budget_fit(avg_cost, body.budget)
        pop_boost = (float(row.get("popularity", 50)) / 100.0) * 0.15

        # Combined score: 55% semantic/keyword match, 30% budget fit, 15% popularity
        combined = (0.55 * sim) + (0.30 * b_fit) + pop_boost

        reasons = _generate_reasons(
            place=row.to_dict(),
            query_terms=query_terms,
            user_budget=body.budget,
            user_history_tags=set(),
        )

        lat = float(row["lat"]) if pd.notna(row.get("lat")) else None
        lng = float(row["lng"]) if pd.notna(row.get("lng")) else None

        results.append(
            RecommendedPlace(
                id=int(row["id"]),
                name=str(row["name"]),
                description=str(row["description"]),
                tags=_parse_tags(row.get("tags", "")),
                region=str(row.get("region", "")),
                avg_cost=avg_cost,
                popularity=int(row.get("popularity", 50)),
                similarity_score=round(sim, 4),
                budget_fit_score=round(b_fit, 4),
                combined_score=round(combined, 4),
                lat=lat,
                lng=lng,
                image=str(row.get("image", "")) if pd.notna(row.get("image")) else None,
                why_recommended=reasons,
            )
        )

    results.sort(key=lambda p: p.combined_score, reverse=True)
    top = results[: body.top_k]

    return RecommendResponse(
        query=query_str,
        budget=body.budget,
        count=len(top),
        is_personalized=False,
        recommendations=top,
    )


@app.post("/recommend-personalized", response_model=RecommendResponse)
def recommend_personalized(body: PersonalizedRecommendRequest) -> RecommendResponse:
    if registry.recommender_places is None or registry.recommender_vectorizer is None:
        raise HTTPException(status_code=503, detail="Recommender model not loaded.")

    has_history = bool(body.user_history_tags or body.liked_place_ids or body.visited_destinations)
    history_tags_set = set(t.lower() for t in body.user_history_tags)

    # Base query
    query_str = f"{body.mood.strip().lower()} {' '.join(body.tags).strip().lower()}".strip()
    query_terms = set(query_str.replace("|", " ").replace(",", " ").split())

    df = registry.recommender_places.copy()

    # Exclude already visited destinations if provided
    visited_lower = {v.lower() for v in body.visited_destinations}
    if visited_lower:
        df = df[~df["name"].str.lower().isin(visited_lower)]

    if body.region_filter:
        df_filtered = df[df["region"].str.lower() == body.region_filter.lower()]
        if not df_filtered.empty:
            indices = df_filtered.index.tolist()
        else:
            indices = df.index.tolist()
    else:
        indices = df.index.tolist()

    query_vec = registry.recommender_vectorizer.transform([query_str])
    subset_vectors = registry.recommender_place_vectors[indices]
    lex_sims = cosine_similarity(query_vec, subset_vectors).flatten()
    if registry.recommender_svd is not None and registry.recommender_semantic_vectors is not None:
        from sklearn.preprocessing import normalize
        q_sem = normalize(registry.recommender_svd.transform(query_vec), norm="l2")
        sub_sem = registry.recommender_semantic_vectors[indices]
        sem_sims = np.clip(cosine_similarity(q_sem, sub_sem).flatten(), 0.0, 1.0)
        sims = (0.55 * lex_sims) + (0.45 * sem_sims)
    else:
        sims = lex_sims
    max_sim = float(sims.max()) if sims.size > 0 and sims.max() > 0 else 1.0

    results: list[RecommendedPlace] = []
    liked_ids_set = set(body.liked_place_ids)

    for i, orig_idx in enumerate(indices):
        row = df.loc[orig_idx]
        avg_cost = float(row.get("avg_cost", 0))
        sim = float(sims[i]) / max_sim
        b_fit = _budget_fit(avg_cost, body.budget)
        pop_boost = (float(row.get("popularity", 50)) / 100.0) * 0.15

        place_tags = set(_parse_tags(row.get("tags", "")))

        # Personalization boost: tag overlap with user history
        if has_history and history_tags_set:
            overlap = len(place_tags.intersection(history_tags_set))
            history_boost = min(0.15, overlap * 0.05)
        else:
            history_boost = 0.0

        # Liked place boost (if place is directly liked or very similar)
        liked_boost = 0.10 if int(row["id"]) in liked_ids_set else 0.0

        combined = (0.50 * sim) + (0.25 * b_fit) + pop_boost + history_boost + liked_boost

        reasons = _generate_reasons(
            place=row.to_dict(),
            query_terms=query_terms,
            user_budget=body.budget,
            user_history_tags=history_tags_set,
        )

        lat = float(row["lat"]) if pd.notna(row.get("lat")) else None
        lng = float(row["lng"]) if pd.notna(row.get("lng")) else None

        results.append(
            RecommendedPlace(
                id=int(row["id"]),
                name=str(row["name"]),
                description=str(row["description"]),
                tags=_parse_tags(row.get("tags", "")),
                region=str(row.get("region", "")),
                avg_cost=avg_cost,
                popularity=int(row.get("popularity", 50)),
                similarity_score=round(sim, 4),
                budget_fit_score=round(b_fit, 4),
                combined_score=round(combined, 4),
                lat=lat,
                lng=lng,
                image=str(row.get("image", "")) if pd.notna(row.get("image")) else None,
                why_recommended=reasons,
            )
        )

    results.sort(key=lambda p: p.combined_score, reverse=True)
    top = results[: body.top_k]

    return RecommendResponse(
        query=query_str,
        budget=body.budget,
        count=len(top),
        is_personalized=has_history,
        recommendations=top,
    )


@app.get("/similar-places/{place_id}")
def similar_places(place_id: int, top_k: int = 5) -> dict[str, Any]:
    if registry.recommender_places is None or registry.recommender_place_vectors is None:
        raise HTTPException(status_code=503, detail="Recommender model not loaded.")

    df = registry.recommender_places
    matching = df[df["id"] == place_id]
    if matching.empty:
        raise HTTPException(status_code=404, detail=f"Place ID {place_id} not found in catalog.")

    idx = matching.index[0]
    target_vec = registry.recommender_place_vectors[idx]
    sims = cosine_similarity(target_vec, registry.recommender_place_vectors).flatten()

    # Zero out target itself
    sims[idx] = -1.0
    top_indices = sims.argsort()[-top_k:][::-1]

    results = []
    for i in top_indices:
        r = df.loc[i]
        results.append({
            "id": int(r["id"]),
            "name": str(r["name"]),
            "region": str(r.get("region", "")),
            "description": str(r.get("description", "")),
            "tags": _parse_tags(r.get("tags", "")),
            "avg_cost": float(r.get("avg_cost", 0)),
            "popularity": int(r.get("popularity", 50)),
            "similarity_score": round(float(sims[i]), 4),
            "lat": float(r["lat"]) if pd.notna(r.get("lat")) else None,
            "lng": float(r["lng"]) if pd.notna(r.get("lng")) else None,
        })

    return {
        "target_place": str(matching.iloc[0]["name"]),
        "similar_places": results,
    }


@app.post("/predict-budget", response_model=PredictBudgetResponse)
def predict_budget(body: PredictBudgetRequest) -> PredictBudgetResponse:
    if registry.budget_pipeline is None:
        raise HTTPException(status_code=503, detail="Budget model not loaded.")

    # Calculate regional average place cost if not provided
    avg_cost = body.avg_place_cost
    if avg_cost is None:
        if registry.recommender_places is not None:
            reg_matches = registry.recommender_places[
                registry.recommender_places["region"].str.lower() == body.region.lower()
            ]
            if not reg_matches.empty:
                avg_cost = float(reg_matches["avg_cost"].mean())
        if avg_cost is None:
            avg_cost = 3200.0

    features_dict = {
        "region": body.region,
        "duration_days": body.duration_days,
        "travelers": body.travelers,
        "month": body.month,
        "hotel_style": body.hotel_style.lower(),
        "transport_mode": body.transport_mode.lower() if body.transport_mode else "train",
        "food_preference": body.food_preference.lower() if body.food_preference else "mixed",
        "group_type": body.group_type.lower() if body.group_type else "couple",
        "num_destinations": body.num_destinations or 2,
        "avg_place_cost": avg_cost,
        "person_days": float(body.duration_days) * float(body.travelers),
        "is_peak_season": 1 if int(body.month) in (10, 11, 12, 1, 3, 4, 5) else 0,
    }

    features_df = pd.DataFrame([features_dict])

    try:
        predicted = float(registry.budget_pipeline.predict(features_df)[0])
    except Exception as e:
        logger.error("Budget prediction error: %s", e)
        raise HTTPException(status_code=400, detail=f"Prediction failed: {e}")

    margin = float(registry.budget_meta.get("confidence_margin", 14990.0))

    return PredictBudgetResponse(
        predicted_cost=round(predicted, 2),
        confidence_low=round(max(2000.0, predicted - margin), 2),
        confidence_high=round(predicted + margin, 2),
        confidence_margin=round(margin, 2),
        currency="INR",
        model_name=registry.budget_meta.get("model_name", "GradientBoosting"),
        r2_score=registry.budget_meta.get("r2"),
        mae=registry.budget_meta.get("mae"),
        is_synthetic_warning=True,
        inputs=features_dict,
    )


@app.post("/predict-budget-detailed", response_model=DetailedBudgetResponse)
def predict_budget_detailed(body: PredictBudgetRequest) -> DetailedBudgetResponse:
    base_res = predict_budget(body)
    total = base_res.predicted_cost

    if registry.budget_breakdown_pipeline is not None:
        try:
            features_df = pd.DataFrame([base_res.inputs])
            raw_bd = registry.budget_breakdown_pipeline.predict(features_df)[0]
            raw_bd = [max(0.0, float(v)) for v in raw_bd]
            raw_sum = sum(raw_bd) or 1.0
            scale = total / raw_sum
            breakdown = BudgetBreakdown(
                accommodation=round(raw_bd[0] * scale, 2),
                food=round(raw_bd[1] * scale, 2),
                transportation=round(raw_bd[2] * scale, 2),
                activities=round(raw_bd[3] * scale, 2),
                miscellaneous=round(raw_bd[4] * scale, 2),
            )
        except Exception:
            breakdown = None
    else:
        breakdown = None

    if breakdown is None:
        hotel_weights = {"budget": 0.30, "standard": 0.38, "premium": 0.46, "luxury": 0.54}
        trans_weights = {"bus": 0.12, "train": 0.18, "flight": 0.30, "self_drive": 0.22}
        h_weight = hotel_weights.get(body.hotel_style.lower(), 0.38)
        t_weight = trans_weights.get(str(body.transport_mode).lower(), 0.18)
        f_weight = 0.22
        a_weight = 0.14
        m_weight = max(0.06, 1.0 - (h_weight + t_weight + f_weight + a_weight))
        sum_w = h_weight + t_weight + f_weight + a_weight + m_weight
        h_w, t_w, f_w, a_w, m_w = [w / sum_w for w in (h_weight, t_weight, f_weight, a_weight, m_weight)]
        breakdown = BudgetBreakdown(
            accommodation=round(total * h_w, 2),
            food=round(total * f_w, 2),
            transportation=round(total * t_w, 2),
            activities=round(total * a_w, 2),
            miscellaneous=round(total * m_w, 2),
        )

    per_person_per_day = round(total / (body.travelers * body.duration_days), 2)

    tips = []
    if body.hotel_style.lower() in ("premium", "luxury"):
        tips.append("Switching from luxury to standard boutique stays can reduce accommodation costs by 30-40%.")
    if str(body.transport_mode).lower() == "flight":
        tips.append("Booking Vande Bharat or Rajdhani Express trains can save 50-70% on transportation.")
    if body.month in (10, 11, 12, 1):
        tips.append(f"Month {body.month} is peak travel season. Off-peak travel (July-September) offers hotel discounts up to 35%.")
    tips.append("Pre-booking monuments and entry tickets online avoids on-site surge charges.")

    return DetailedBudgetResponse(
        predicted_cost=base_res.predicted_cost,
        confidence_low=base_res.confidence_low,
        confidence_high=base_res.confidence_high,
        confidence_margin=base_res.confidence_margin,
        currency="INR",
        model_name=base_res.model_name,
        r2_score=base_res.r2_score,
        mae=base_res.mae,
        is_synthetic_warning=True,
        inputs=base_res.inputs,
        breakdown=breakdown,
        per_person_per_day=per_person_per_day,
        money_saving_tips=tips,
    )


@app.post("/optimize-itinerary", response_model=OptimizeItineraryResponse)
def optimize_itinerary(body: OptimizeItineraryRequest) -> OptimizeItineraryResponse:
    raw_places = body.places
    if not raw_places:
        raise HTTPException(status_code=400, detail="At least one place is required to generate an itinerary.")

    # Parse and validate coordinates
    valid_places: list[dict[str, Any]] = []
    for p in raw_places:
        lat = p.get("lat") or p.get("latitude")
        lng = p.get("lng") or p.get("longitude")
        if lat is not None and lng is not None:
            try:
                valid_places.append({
                    "id": p.get("id"),
                    "name": p.get("name", "Unknown Place"),
                    "region": p.get("region"),
                    "lat": float(lat),
                    "lng": float(lng),
                    "tags": _parse_tags(p.get("tags", "")),
                })
            except (ValueError, TypeError):
                continue

    if not valid_places:
        # Fallback if no lat/lng provided: use places from catalog matching names or default
        if registry.recommender_places is not None:
            df = registry.recommender_places
            for p in raw_places:
                name = str(p.get("name", ""))
                match = df[df["name"].str.lower() == name.lower()]
                if not match.empty and pd.notna(match.iloc[0].get("lat")):
                    r = match.iloc[0]
                    valid_places.append({
                        "id": int(r["id"]),
                        "name": str(r["name"]),
                        "region": str(r.get("region")),
                        "lat": float(r["lat"]),
                        "lng": float(r["lng"]),
                        "tags": _parse_tags(r.get("tags", "")),
                    })

    if not valid_places:
        raise HTTPException(
            status_code=400,
            detail="Could not resolve geographical coordinates for the provided places.",
        )

    # TSP Route Optimization: Nearest Neighbor Greedy Tour
    unvisited = list(valid_places)
    current = unvisited.pop(0)
    ordered_route = [current]

    total_travel_distance = 0.0
    while unvisited:
        nearest_idx = 0
        min_dist = float("inf")
        for i, cand in enumerate(unvisited):
            dist = _haversine_distance(current["lat"], current["lng"], cand["lat"], cand["lng"])
            if dist < min_dist:
                min_dist = dist
                nearest_idx = i

        total_travel_distance += min_dist
        current = unvisited.pop(nearest_idx)
        current["dist_from_prev"] = round(min_dist, 2)
        ordered_route.append(current)

    # Distribute ordered route into days (max ~3-4 attractions per day, max ~9h active time)
    days_count = max(1, body.duration_days)
    places_per_day = math.ceil(len(ordered_route) / days_count)

    speed_kmh = 50.0 if body.transport_mode == "road" else 70.0
    day_itineraries: list[DayItinerary] = []

    for d in range(days_count):
        day_slice = ordered_route[d * places_per_day: (d + 1) * places_per_day]
        if not day_slice:
            break

        stops: list[ItineraryStop] = []
        day_dist = 0.0
        day_hours = 0.0

        for stop_idx, item in enumerate(day_slice):
            dist = item.get("dist_from_prev", 0.0) if stop_idx > 0 else 0.0
            travel_h = round(dist / speed_kmh, 2) if dist > 0 else 0.0
            visit_h = _estimate_visit_hours(item.get("tags", []))

            day_dist += dist
            day_hours += travel_h + visit_h

            stops.append(
                ItineraryStop(
                    id=item.get("id"),
                    name=item["name"],
                    region=item.get("region"),
                    lat=item["lat"],
                    lng=item["lng"],
                    estimated_visit_hours=visit_h,
                    distance_from_prev_km=round(dist, 1),
                    travel_time_hours=travel_h,
                )
            )

        day_itineraries.append(
            DayItinerary(
                day=d + 1,
                places=stops,
                total_travel_km=round(day_dist, 1),
                total_active_hours=round(day_hours, 1),
            )
        )

    return OptimizeItineraryResponse(
        total_destinations=len(ordered_route),
        duration_days=len(day_itineraries),
        total_travel_km=round(total_travel_distance, 1),
        itinerary=day_itineraries,
    )


@app.post("/itinerary/generate-intelligent")
def generate_intelligent_itinerary(body: GenerateItineraryRequest) -> dict[str, Any]:
    places = list(body.candidate_places)
    if not places and registry.recommender_places is not None:
        df = registry.recommender_places
        dest_lower = body.destination.lower().strip()
        matched_df = df[
            df["name"].str.lower().str.contains(dest_lower, na=False) |
            df["region"].str.lower().str.contains(dest_lower, na=False) |
            df["tags"].str.lower().str.contains(dest_lower, na=False)
        ]
        if matched_df.empty:
            matched_df = df.head(15)

        for _, r in matched_df.iterrows():
            if pd.notna(r.get("lat")) and pd.notna(r.get("lng")):
                places.append({
                    "id": int(r["id"]),
                    "name": str(r["name"]),
                    "region": str(r.get("region", "")),
                    "lat": float(r["lat"]),
                    "lng": float(r["lng"]),
                    "tags": _parse_tags(r.get("tags", "")),
                    "avg_cost": float(r.get("avg_cost", 500)),
                    "popularity": int(r.get("popularity", 50)),
                    "image": str(r.get("image", "")) if pd.notna(r.get("image")) else None,
                    "description": str(r.get("description", "")),
                    "category": str(r.get("category", "")),
                })

    if not places:
        raise HTTPException(
            status_code=400,
            detail=f"No attractions with valid coordinates found for destination: {body.destination}"
        )

    res = build_full_itinerary(
        places=places,
        starting_location=body.starting_location,
        destination=body.destination,
        duration_days=body.duration_days,
        travelers=body.travelers,
        total_budget=body.total_budget,
        transport_mode=body.transport_mode,
        pace=body.pace,
        travel_interests=body.travel_interests,
        preferred_activities=body.preferred_activities,
        excluded_place_names=body.excluded_places,
    )
    return res


class RecalculateItineraryRequest(BaseModel):
    days: list[dict[str, Any]] = Field(..., min_length=1)
    transport_mode: str = "car"
    pace: str = "balanced"
    total_budget: float = 25000.0
    travelers: int = 2


@app.post("/itinerary/recalculate")
def recalculate_route(body: RecalculateItineraryRequest) -> dict[str, Any]:
    return recalculate_itinerary(
        days=body.days,
        transport_mode=body.transport_mode,
        pace=body.pace,
        total_budget=body.total_budget,
        travelers=body.travelers,
    )


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8001))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
