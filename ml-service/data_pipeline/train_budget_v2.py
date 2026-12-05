"""
GhumoO — Upgraded Budget Prediction Model Trainer v2
======================================================
Trains and compares multiple regression models for trip budget prediction.

Models evaluated:
  1. RandomForestRegressor (baseline — same as v1 but more features)
  2. GradientBoostingRegressor (usually better on tabular data)
  3. XGBoost (best if installed — pip install xgboost)

Features (v2 — 10 total):
  region, duration_days, travelers, month, hotel_style,
  transport_mode, food_preference, group_type, num_destinations, avg_place_cost

Target: actual_cost (total trip cost in INR)

Evaluation:
  - Train/test split (80/20)
  - Cross-validation MAE (5-fold on train set)
  - Final test MAE, RMSE, R²
  - Feature importance from best model

Run:
    python data_pipeline/train_budget_v2.py
    python data_pipeline/train_budget_v2.py --csv data/trips_v2.csv --cv-folds 5
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "models"

FEATURE_COLUMNS = [
    "region", "duration_days", "travelers", "month",
    "hotel_style", "transport_mode", "food_preference",
    "group_type", "num_destinations", "avg_place_cost",
]
TARGET = "actual_cost"
CATEGORICAL = ["region", "hotel_style", "transport_mode", "food_preference", "group_type"]
NUMERIC = ["duration_days", "travelers", "month", "num_destinations", "avg_place_cost"]


def build_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL),
            ("num", StandardScaler(), NUMERIC),
        ]
    )


def try_xgboost() -> object | None:
    try:
        from xgboost import XGBRegressor
        return XGBRegressor(
            n_estimators=400, max_depth=8, learning_rate=0.05,
            subsample=0.85, colsample_bytree=0.85,
            random_state=42, n_jobs=-1,
            eval_metric="mae",
        )
    except ImportError:
        return None


def get_candidate_models(seed: int) -> dict[str, object]:
    models = {
        "RandomForest": RandomForestRegressor(
            n_estimators=300, max_depth=18, min_samples_leaf=2,
            random_state=seed, n_jobs=-1,
        ),
        "GradientBoosting": GradientBoostingRegressor(
            n_estimators=300, learning_rate=0.06, max_depth=8,
            subsample=0.85, random_state=seed,
        ),
    }
    xgb = try_xgboost()
    if xgb is not None:
        models["XGBoost"] = xgb
        print("  XGBoost available — will be evaluated")
    else:
        print("  XGBoost not installed (pip install xgboost for potentially better results)")
    return models


def cross_validate_model(pipeline: Pipeline, X_train: pd.DataFrame, y_train: pd.Series,
                          n_folds: int) -> float:
    kf = KFold(n_splits=n_folds, shuffle=True, random_state=42)
    scores = cross_val_score(pipeline, X_train, y_train,
                              scoring="neg_mean_absolute_error", cv=kf, n_jobs=-1)
    return float(-scores.mean())


def evaluate_on_test(pipeline: Pipeline, X_test: pd.DataFrame, y_test: pd.Series) -> dict:
    y_pred = pipeline.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
    r2 = r2_score(y_test, y_pred)
    residuals = np.abs(y_test.values - y_pred)
    return {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "r2": round(r2, 4),
        "confidence_margin_p80": round(float(np.percentile(residuals, 80)), 2),
        "confidence_margin_p90": round(float(np.percentile(residuals, 90)), 2),
    }


def get_feature_importance(pipeline: Pipeline, preprocessor: ColumnTransformer) -> dict:
    """Extract feature importances from the final model."""
    try:
        model = pipeline.named_steps["regressor"]
        if hasattr(model, "feature_importances_"):
            fi = model.feature_importances_
            # Get feature names from preprocessor
            cat_names = pipeline.named_steps["preprocessor"].transformers_[0][1]\
                .get_feature_names_out(CATEGORICAL).tolist()
            num_names = NUMERIC
            all_names = cat_names + num_names
            importance_dict = dict(sorted(
                zip(all_names, fi.tolist()),
                key=lambda x: -x[1]
            )[:15])  # Top 15
            return importance_dict
    except Exception:
        pass
    return {}


def train(csv_path: Path, models_dir: Path, test_size: float,
          seed: int, cv_folds: int) -> None:

    print(f"\nLoading data from {csv_path}...")
    df = pd.read_csv(csv_path)

    # Check which features are available
    available_features = [c for c in FEATURE_COLUMNS if c in df.columns]
    missing_features = [c for c in FEATURE_COLUMNS if c not in df.columns]
    if missing_features:
        print(f"  ⚠ Missing features (using subset): {missing_features}")
    if TARGET not in df.columns:
        raise ValueError(f"Target column '{TARGET}' not found in {csv_path}")

    features_to_use = available_features
    cats_to_use = [c for c in CATEGORICAL if c in features_to_use]
    nums_to_use = [c for c in NUMERIC if c in features_to_use]

    X = df[features_to_use]
    y = df[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=seed
    )
    print(f"  Train: {len(X_train)} | Test: {len(X_test)}")
    print(f"  Target — mean: ₹{y.mean():,.0f} | median: ₹{y.median():,.0f}")

    # Build preprocessor for available features
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cats_to_use),
            ("num", StandardScaler(), nums_to_use),
        ]
    )

    # Evaluate all candidate models
    candidates = get_candidate_models(seed)
    results: dict[str, dict] = {}

    print(f"\nEvaluating {len(candidates)} models with {cv_folds}-fold CV...")
    for name, model_obj in candidates.items():
        print(f"\n  [{name}]")
        pipeline = Pipeline([
            ("preprocessor", preprocessor),
            ("regressor", model_obj),
        ])
        cv_mae = cross_validate_model(pipeline, X_train, y_train, cv_folds)
        print(f"    CV MAE ({cv_folds}-fold): ₹{cv_mae:,.0f}")
        results[name] = {"cv_mae": cv_mae, "pipeline": pipeline}

    # Select best model by CV MAE
    best_name = min(results, key=lambda n: results[n]["cv_mae"])
    print(f"\nBest model: {best_name} (CV MAE: ₹{results[best_name]['cv_mae']:,.0f})")

    # Retrain best model on full train set, evaluate on test
    best_pipeline = results[best_name]["pipeline"]
    best_pipeline.fit(X_train, y_train)
    test_metrics = evaluate_on_test(best_pipeline, X_test, y_test)

    print(f"\nTest set evaluation ({best_name}):")
    print(f"  MAE  : ₹{test_metrics['mae']:,.0f}")
    print(f"  RMSE : ₹{test_metrics['rmse']:,.0f}")
    print(f"  R²   : {test_metrics['r2']:.4f}")
    print(f"  80th pct margin: ₹{test_metrics['confidence_margin_p80']:,.0f}")

    # Compare all final test MAEs
    all_model_metrics = {}
    for name, res in results.items():
        pipe = res["pipeline"]
        if name != best_name:
            pipe.fit(X_train, y_train)
        m = evaluate_on_test(pipe, X_test, y_test)
        all_model_metrics[name] = {"cv_mae": res["cv_mae"], **m}

    print("\nAll model comparison (test set):")
    for name, m in all_model_metrics.items():
        marker = " ← SELECTED" if name == best_name else ""
        print(f"  {name:<20} MAE: ₹{m['mae']:,.0f}  R²: {m['r2']:.3f}{marker}")

    # Feature importance
    fi = get_feature_importance(best_pipeline, preprocessor)

    # Save model and metadata
    models_dir.mkdir(parents=True, exist_ok=True)
    model_path = models_dir / "budget_model.joblib"
    meta_path = models_dir / "budget_meta.joblib"

    joblib.dump(best_pipeline, model_path)

    meta = {
        "model_name": best_name,
        "features_used": features_to_use,
        "categorical_features": cats_to_use,
        "numeric_features": nums_to_use,
        "mae": test_metrics["mae"],
        "rmse": test_metrics["rmse"],
        "r2": test_metrics["r2"],
        "cv_mae": results[best_name]["cv_mae"],
        "confidence_margin": test_metrics["confidence_margin_p80"],
        "confidence_margin_p90": test_metrics["confidence_margin_p90"],
        "training_samples": len(X_train),
        "test_samples": len(X_test),
        "training_date": datetime.now().isoformat(),
        "data_note": "TRAINED ON SYNTHETIC DATA. Real-world accuracy not validated.",
        "feature_importance_top15": fi,
        "all_model_comparison": all_model_metrics,
        "xgboost_available": try_xgboost() is not None,
    }
    joblib.dump(meta, meta_path)

    # Also save human-readable JSON report
    report_path = models_dir / "budget_model_report.json"
    meta_json = {k: v for k, v in meta.items() if k not in ("feature_importance_top15",)}
    meta_json["feature_importance_top15"] = fi
    with open(report_path, "w") as f:
        json.dump(meta_json, f, indent=2, default=str)

    print(f"\n✓ Saved model      → {model_path}")
    print(f"✓ Saved metadata   → {meta_path}")
    print(f"✓ Saved JSON report→ {report_path}")
    print(f"\n⚠  Data note: {meta['data_note']}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Train budget prediction model v2")
    parser.add_argument("--csv", type=str, default="data/trips_v2.csv")
    parser.add_argument("--fallback-csv", type=str, default="data/trips.csv",
                        help="Fallback if v2 CSV not found")
    parser.add_argument("--models-dir", type=str, default="models")
    parser.add_argument("--test-size", type=float, default=0.20)
    parser.add_argument("--cv-folds", type=int, default=5)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    csv_path = ROOT / args.csv
    if not csv_path.exists():
        fallback = ROOT / args.fallback_csv
        if fallback.exists():
            print(f"  {csv_path} not found — using fallback: {fallback}")
            csv_path = fallback
        else:
            raise FileNotFoundError(
                f"{csv_path} not found.\n"
                "Run: python data_pipeline/generate_trips_v2.py"
            )

    train(
        csv_path=csv_path,
        models_dir=ROOT / args.models_dir,
        test_size=args.test_size,
        seed=args.seed,
        cv_folds=args.cv_folds,
    )


if __name__ == "__main__":
    main()
