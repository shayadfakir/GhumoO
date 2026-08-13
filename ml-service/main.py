"""
GhumoO ML microservice — place recommendations and budget prediction.

Run (dev):
    uvicorn main:app --reload --port 8001

Run (production / Render):
    python main.py
    # Render injects $PORT automatically.
"""

from __future__ import annotations

import os

from functools import lru_cache
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parent
MODELS_DIR = ROOT / "models"

app = FastAPI(
    title="GhumoO ML Service",
    description="TF-IDF place recommendations and budget prediction for GhumoO",
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
# In production set BACKEND_URL to your Render Express service URL.
# CORS_ORIGINS overrides the full list (comma-separated) when set.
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
_allowed_origins: list[str] = (
    [o.strip() for o in _cors_env.split(",") if o.strip()]
    if _cors_env
    else _default_origins
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------


class RecommendRequest(BaseModel):
    mood: str = Field(..., examples=["adventure"])
    budget: float = Field(..., gt=0, examples=[15000])
    tags: list[str] = Field(default_factory=list, examples=[["nature", "trek"]])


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


class RecommendResponse(BaseModel):
    query: str
    budget: float
    count: int
    recommendations: list[RecommendedPlace]


class PredictBudgetRequest(BaseModel):
    region: str = Field(..., examples=["Rajasthan"])
    duration_days: int = Field(..., ge=1, le=90, examples=[5])
    travelers: int = Field(..., ge=1, le=20, examples=[2])
    month: int = Field(..., ge=1, le=12, examples=[10])
    hotel_style: str = Field(..., examples=["standard"])


class PredictBudgetResponse(BaseModel):
    predicted_cost: float
    confidence_low: float
    confidence_high: float
    currency: str = "INR"
    inputs: dict[str, Any]


class HealthResponse(BaseModel):
    status: str
    recommender_loaded: bool
    budget_model_loaded: bool


# ---------------------------------------------------------------------------
# Model loading
# ---------------------------------------------------------------------------


class RecommenderArtifacts:
    def __init__(self) -> None:
        self.vectorizer = joblib.load(MODELS_DIR / "recommender_vectorizer.joblib")
        self.place_vectors = joblib.load(MODELS_DIR / "recommender_place_vectors.joblib")
        self.places: pd.DataFrame = joblib.load(MODELS_DIR / "recommender_places.joblib")


class BudgetArtifacts:
    def __init__(self) -> None:
        self.pipeline = joblib.load(MODELS_DIR / "budget_model.joblib")
        meta_path = MODELS_DIR / "budget_meta.joblib"
        self.meta: dict[str, float] = joblib.load(meta_path) if meta_path.exists() else {"confidence_margin": 5000.0}


def _artifact_exists(*names: str) -> bool:
    return all((MODELS_DIR / name).exists() for name in names)


@lru_cache(maxsize=1)
def get_recommender() -> RecommenderArtifacts | None:
    if not _artifact_exists(
        "recommender_vectorizer.joblib",
        "recommender_place_vectors.joblib",
        "recommender_places.joblib",
    ):
        return None
    return RecommenderArtifacts()


@lru_cache(maxsize=1)
def get_budget_model() -> BudgetArtifacts | None:
    if not _artifact_exists("budget_model.joblib"):
        return None
    return BudgetArtifacts()


# ---------------------------------------------------------------------------
# Scoring helpers
# ---------------------------------------------------------------------------


def _parse_tags(raw: str) -> list[str]:
    if not raw or (isinstance(raw, float) and np.isnan(raw)):
        return []
    return [t.strip() for t in str(raw).replace("|", ",").split(",") if t.strip()]


def _budget_fit_score(place_cost: float, user_budget: float) -> float:
    if user_budget <= 0:
        return 0.0
    diff = abs(place_cost - user_budget)
    return float(max(0.0, 1.0 - diff / user_budget))


def _build_query(mood: str, tags: list[str]) -> str:
    parts = [mood.strip().lower()]
    parts.extend(t.strip().lower() for t in tags if t.strip())
    return " ".join(parts)


def rank_places(mood: str, budget: float, tags: list[str], top_k: int = 10) -> RecommendResponse:
    rec = get_recommender()
    if rec is None:
        raise HTTPException(
            status_code=503,
            detail="Recommender not loaded. Run: python train_recommender.py",
        )

    query = _build_query(mood, tags)
    query_vec = rec.vectorizer.transform([query])
    sims = cosine_similarity(query_vec, rec.place_vectors).flatten()

    sim_max = float(sims.max()) if sims.size else 1.0
    if sim_max <= 0:
        sim_max = 1.0

    results: list[RecommendedPlace] = []
    for idx, row in rec.places.iterrows():
        avg_cost = float(row["avg_cost"])
        sim = float(sims[idx]) / sim_max
        budget_fit = _budget_fit_score(avg_cost, budget)
        popularity_boost = float(row.get("popularity", 0)) / 100.0 * 0.1
        combined = 0.55 * sim + 0.35 * budget_fit + 0.10 * popularity_boost

        results.append(
            RecommendedPlace(
                id=int(row["id"]),
                name=str(row["name"]),
                description=str(row["description"]),
                tags=_parse_tags(row["tags"]),
                region=str(row["region"]),
                avg_cost=avg_cost,
                popularity=int(row["popularity"]),
                similarity_score=round(sim, 4),
                budget_fit_score=round(budget_fit, 4),
                combined_score=round(combined, 4),
            )
        )

    results.sort(key=lambda p: p.combined_score, reverse=True)
    top = results[:top_k]

    return RecommendResponse(
        query=query,
        budget=budget,
        count=len(top),
        recommendations=top,
    )


def predict_budget(payload: PredictBudgetRequest) -> PredictBudgetResponse:
    model = get_budget_model()
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Budget model not loaded. Run: python generate_synthetic_trips.py && python train_budget_model.py",
        )

    # Use regional average place cost as a reasonable default feature
    avg_place_cost = _default_avg_place_cost(payload.region)

    features = pd.DataFrame(
        [
            {
                "region": payload.region,
                "duration_days": payload.duration_days,
                "travelers": payload.travelers,
                "month": payload.month,
                "hotel_style": payload.hotel_style.lower(),
                "avg_place_cost": avg_place_cost,
            }
        ]
    )

    predicted = float(model.pipeline.predict(features)[0])
    margin = float(model.meta.get("confidence_margin", 5000.0))

    return PredictBudgetResponse(
        predicted_cost=round(predicted, 2),
        confidence_low=round(max(0.0, predicted - margin), 2),
        confidence_high=round(predicted + margin, 2),
        inputs={
            "region": payload.region,
            "duration_days": payload.duration_days,
            "travelers": payload.travelers,
            "month": payload.month,
            "hotel_style": payload.hotel_style.lower(),
            "avg_place_cost": avg_place_cost,
        },
    )


def _default_avg_place_cost(region: str) -> float:
    rec = get_recommender()
    if rec is not None:
        subset = rec.places[rec.places["region"].str.lower() == region.lower()]
        if not subset.empty:
            return float(subset["avg_cost"].mean())
    defaults = {
        "rajasthan": 9000,
        "goa": 15000,
        "kerala": 12000,
        "uttarakhand": 10000,
        "himachal pradesh": 14000,
        "karnataka": 8500,
        "maharashtra": 5000,
        "uttar pradesh": 7000,
        "ladakh": 25000,
        "tamil nadu": 9500,
        "west bengal": 11000,
        "punjab": 4500,
        "andaman": 22000,
    }
    return float(defaults.get(region.lower(), 8000))


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        recommender_loaded=get_recommender() is not None,
        budget_model_loaded=get_budget_model() is not None,
    )


@app.post("/recommend", response_model=RecommendResponse)
def recommend(body: RecommendRequest) -> RecommendResponse:
    return rank_places(body.mood, body.budget, body.tags, top_k=10)


@app.post("/predict-budget", response_model=PredictBudgetResponse)
def predict_budget_route(body: PredictBudgetRequest) -> PredictBudgetResponse:
    return predict_budget(body)


# ---------------------------------------------------------------------------
# Entrypoint (used by Render: python main.py)
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8001))
    uvicorn.run("main:app", host="0.0.0.0", port=port)
