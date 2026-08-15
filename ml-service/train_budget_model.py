"""
Train a RandomForest budget predictor and persist the pipeline with joblib.

Usage:
    python generate_synthetic_trips.py
    python train_budget_model.py
"""

from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


FEATURE_COLUMNS = [
    "region",
    "duration_days",
    "travelers",
    "month",
    "hotel_style",
    "avg_place_cost",
]
TARGET_COLUMN = "actual_cost"
CATEGORICAL = ["region", "hotel_style"]
NUMERIC = ["duration_days", "travelers", "month", "avg_place_cost"]


def train(csv_path: Path, models_dir: Path, test_size: float, random_state: int) -> None:
    df = pd.read_csv(csv_path)
    required = set(FEATURE_COLUMNS + [TARGET_COLUMN])
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"CSV missing columns: {sorted(missing)}")

    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
            ("num", "passthrough", NUMERIC),
        ]
    )

    model = RandomForestRegressor(
        n_estimators=200,
        max_depth=16,
        min_samples_leaf=2,
        random_state=random_state,
        n_jobs=-1,
    )

    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("regressor", model),
        ]
    )

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)

    print("Budget model evaluation (test set)")
    print(f"  MAE : INR {mae:,.2f}")
    print(f"  R^2 : {r2:.4f}")
    print(f"  Samples - train: {len(X_train)}, test: {len(X_test)}")

    residuals = np.abs(y_test.values - y_pred)
    margin = float(np.percentile(residuals, 80))

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, models_dir / "budget_model.joblib")
    joblib.dump({"confidence_margin": margin, "mae": mae, "r2": r2}, models_dir / "budget_meta.joblib")

    print(f"Saved model to {models_dir / 'budget_model.joblib'}")
    print(f"Confidence margin (80th pct residual): INR {margin:,.2f}")


def main() -> None:
    root = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description="Train budget RandomForest model")
    parser.add_argument("--csv", type=str, default="data/trips.csv")
    parser.add_argument("--models-dir", type=str, default="models")
    parser.add_argument("--test-size", type=float, default=0.2)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    csv_path = root / args.csv
    if not csv_path.exists():
        raise FileNotFoundError(
            f"{csv_path} not found. Run: python generate_synthetic_trips.py"
        )

    train(csv_path, root / args.models_dir, args.test_size, args.seed)


if __name__ == "__main__":
    main()
