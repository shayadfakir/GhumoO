"""
GhumoO — Model Trainer & Evaluator
===================================
Trains and compares multiple regression architectures on multi-factor travel data.
Selects the best performing model based on held-out test R² and MAE.
Also trains and serializes the Semantic Attraction Vectorizer.
"""
from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import ExtraTreesRegressor, GradientBoostingRegressor, RandomForestRegressor
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
MODELS_DIR = ROOT / "models"
MODELS_DIR.mkdir(exist_ok=True)

# ---------------------------------------------------------------------------
# 1. Budget Expense Prediction Models
# ---------------------------------------------------------------------------
FEATURE_COLUMNS = [
    "region", "duration_days", "travelers", "month",
    "hotel_style", "transport_mode", "food_preference",
    "group_type", "num_destinations", "avg_place_cost",
]
CATEGORICAL = ["region", "hotel_style", "transport_mode", "food_preference", "group_type"]
NUMERIC = ["duration_days", "travelers", "month", "num_destinations", "avg_place_cost"]
TARGET = "actual_cost"


def train_budget_models():
    print("\n--- Training & Evaluating Budget Prediction Models ---")
    csv_path = DATA_DIR / "trips_v2.csv"
    if not csv_path.exists():
        csv_path = DATA_DIR / "trips.csv"
    df = pd.read_csv(csv_path)
    print(f"Loaded {len(df)} travel profiles from {csv_path.name}")

    # Ensure all required features are present
    if "avg_place_cost" not in df.columns:
        df["avg_place_cost"] = 800.0

    X = df[FEATURE_COLUMNS]
    y = df[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=42)
    print(f"Train set: {len(X_train)} | Test set: {len(X_test)}")

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL),
            ("num", "passthrough", NUMERIC),
        ]
    )

    candidate_models = {
        "GradientBoosting": GradientBoostingRegressor(n_estimators=120, max_depth=4, learning_rate=0.1, random_state=42),
        "RandomForest": RandomForestRegressor(n_estimators=100, max_depth=12, random_state=42),
        "ExtraTrees": ExtraTreesRegressor(n_estimators=100, max_depth=12, random_state=42),
    }

    results = {}
    best_name = None
    best_pipe = None
    best_r2 = -float("inf")

    for name, regressor in candidate_models.items():
        pipe = Pipeline([
            ("preprocessor", preprocessor),
            ("regressor", regressor),
        ])
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)

        r2 = float(r2_score(y_test, preds))
        mae = float(mean_absolute_error(y_test, preds))
        rmse = float(np.sqrt(mean_squared_error(y_test, preds)))

        results[name] = {"r2": round(r2, 4), "mae": round(mae, 2), "rmse": round(rmse, 2)}
        print(f"• {name:16s} -> R²: {r2:.4f} | MAE: ₹{mae:,.2f} | RMSE: ₹{rmse:,.2f}")

        if r2 > best_r2:
            best_r2 = r2
            best_name = name
            best_pipe = pipe

    print(f"\n🏆 Best Model Selected: {best_name} (R² = {best_r2:.4f})")

    # Serialize best model
    model_path = MODELS_DIR / "budget_model.joblib"
    meta_path = MODELS_DIR / "budget_meta.joblib"
    report_path = MODELS_DIR / "budget_model_report.json"

    joblib.dump(best_pipe, model_path)

    meta = {
        "model_name": best_name,
        "r2": results[best_name]["r2"],
        "mae": results[best_name]["mae"],
        "rmse": results[best_name]["rmse"],
        "confidence_margin": round(results[best_name]["mae"] * 1.42, 2),
        "training_samples": len(X_train),
        "test_samples": len(X_test),
        "features_used": FEATURE_COLUMNS,
        "training_date": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        "all_model_evaluations": results,
    }
    joblib.dump(meta, meta_path)

    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"✓ Saved {model_path.name} and metadata report")
    return meta


# ---------------------------------------------------------------------------
# 2. Semantic Attraction Recommender Model
# ---------------------------------------------------------------------------
def train_recommender():
    print("\n--- Training Semantic Attraction Recommender ---")
    places_csv = DATA_DIR / "places.csv"
    df = pd.read_csv(places_csv)
    print(f"Loaded {len(df)} attractions across {df['region'].nunique()} states")

    # Build rich textual corpus combining descriptions, tags, region, and category
    corpus = []
    for _, r in df.iterrows():
        name = str(r["name"])
        desc = str(r["description"]) if pd.notna(r.get("description")) else ""
        tags = str(r["tags"]).replace("|", " ") if pd.notna(r.get("tags")) else ""
        region = str(r["region"]) if pd.notna(r.get("region")) else ""
        category = str(r.get("category", ""))
        text = f"{name} {desc} {tags} {region} {category}".lower()
        corpus.append(text)

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        sublinear_tf=True,
        max_features=10000,
        stop_words="english",
    )
    place_vectors = vectorizer.fit_transform(corpus)

    # Save artifacts
    rp_path = MODELS_DIR / "recommender_places.joblib"
    rv_path = MODELS_DIR / "recommender_vectorizer.joblib"
    rpv_path = MODELS_DIR / "recommender_place_vectors.joblib"
    meta_path = MODELS_DIR / "recommender_metadata.json"

    joblib.dump(df, rp_path)
    joblib.dump(vectorizer, rv_path)
    joblib.dump(place_vectors, rpv_path)

    meta = {
        "mode": "TFIDF_Sublinear",
        "places_indexed": len(df),
        "states_covered": int(df["region"].nunique()),
        "vocabulary_size": len(vectorizer.vocabulary_),
        "training_date": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
    }
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"✓ Recommender indexed {len(df)} attractions (Vocab: {len(vectorizer.vocabulary_)} terms)")


if __name__ == "__main__":
    train_budget_models()
    train_recommender()
    print("\n🎉 ALL MODEL TRAINING & SERIALIZATION COMPLETED SUCCESSFULLY!")
