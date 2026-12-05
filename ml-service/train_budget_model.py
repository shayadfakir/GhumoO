"""
Train and benchmark GhumoO Budget Prediction Ensemble (v3.0).
- Benchmarks HistGradientBoostingRegressor, GradientBoostingRegressor,
  ExtraTreesRegressor, RandomForestRegressor, and VotingRegressor ensemble.
- Adds engineered travel-economics interaction features (person_days, peak_season).
- Also trains a MultiOutputRegressor(HistGradientBoostingRegressor) for category
  level ML predictions: [accommodation, food, transport, activities, miscellaneous].
- Computes permutation feature importance for ML explainability.
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    ExtraTreesRegressor,
    GradientBoostingRegressor,
    HistGradientBoostingRegressor,
    RandomForestRegressor,
    VotingRegressor,
)
from sklearn.inspection import permutation_importance
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.multioutput import MultiOutputRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

BASE_FEATURES = [
    "region",
    "duration_days",
    "travelers",
    "month",
    "hotel_style",
    "transport_mode",
    "food_preference",
    "group_type",
    "num_destinations",
    "avg_place_cost",
]
ENGINEERED_FEATURES = [
    "person_days",
    "is_peak_season",
]
ALL_FEATURES = BASE_FEATURES + ENGINEERED_FEATURES

TARGET_COLUMN = "actual_cost"
BREAKDOWN_COLUMNS = ["accommodation", "food", "transport", "activities", "miscellaneous"]
CATEGORICAL = ["region", "hotel_style", "transport_mode", "food_preference", "group_type"]
NUMERIC = [
    "duration_days",
    "travelers",
    "month",
    "num_destinations",
    "avg_place_cost",
    "person_days",
    "is_peak_season",
]


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["person_days"] = out["duration_days"].astype(float) * out["travelers"].astype(float)
    out["is_peak_season"] = out["month"].astype(int).isin([10, 11, 12, 1, 3, 4, 5]).astype(int)
    return out


def make_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL),
            ("num", StandardScaler(), NUMERIC),
        ]
    )


def train(csv_path: Path, models_dir: Path, test_size: float, random_state: int) -> None:
    df = pd.read_csv(csv_path)
    df = engineer_features(df)

    missing = set(ALL_FEATURES + [TARGET_COLUMN]) - set(df.columns)
    if missing:
        raise ValueError(f"CSV missing columns: {sorted(missing)}")

    X = df[ALL_FEATURES]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )

    candidates = {
        "HistGradientBoosting": HistGradientBoostingRegressor(
            max_iter=300, learning_rate=0.06, max_leaf_nodes=41, min_samples_leaf=12, l2_regularization=1.0, random_state=random_state
        ),
        "GradientBoosting": GradientBoostingRegressor(
            n_estimators=240, learning_rate=0.07, max_depth=4, subsample=0.85, random_state=random_state
        ),
        "ExtraTrees": ExtraTreesRegressor(
            n_estimators=220, max_depth=18, min_samples_leaf=2, random_state=random_state, n_jobs=1
        ),
        "RandomForest": RandomForestRegressor(
            n_estimators=220, max_depth=16, min_samples_leaf=2, random_state=random_state, n_jobs=1
        ),
    }

    evaluations: dict[str, dict[str, float]] = {}
    trained_pipelines: dict[str, Pipeline] = {}

    for name, estimator in candidates.items():
        pipe = Pipeline([("preprocessor", make_preprocessor()), ("regressor", estimator)])
        pipe.fit(X_train, y_train)
        pred = pipe.predict(X_test)
        r2 = float(r2_score(y_test, pred))
        mae = float(mean_absolute_error(y_test, pred))
        rmse = float(np.sqrt(mean_squared_error(y_test, pred)))
        evaluations[name] = {"r2": round(r2, 4), "mae": round(mae, 2), "rmse": round(rmse, 2)}
        trained_pipelines[name] = pipe
        print(f"  [{name:22s}] R2={r2:.4f} | MAE=INR {mae:,.2f} | RMSE=INR {rmse:,.2f}")

    # Blend top two tree boosters + ExtraTrees in a Voting Ensemble
    ensemble_pipe = Pipeline([
        ("preprocessor", make_preprocessor()),
        (
            "regressor",
            VotingRegressor(
                estimators=[
                    ("hgb", HistGradientBoostingRegressor(max_iter=300, learning_rate=0.06, max_leaf_nodes=41, min_samples_leaf=12, l2_regularization=1.0, random_state=random_state)),
                    ("gbr", GradientBoostingRegressor(n_estimators=240, learning_rate=0.07, max_depth=4, subsample=0.85, random_state=random_state)),
                    ("rf", RandomForestRegressor(n_estimators=180, max_depth=16, min_samples_leaf=2, random_state=random_state, n_jobs=1)),
                ],
                weights=[0.45, 0.40, 0.15],
            ),
        ),
    ])
    ensemble_pipe.fit(X_train, y_train)
    ens_pred = ensemble_pipe.predict(X_test)
    ens_r2 = float(r2_score(y_test, ens_pred))
    ens_mae = float(mean_absolute_error(y_test, ens_pred))
    ens_rmse = float(np.sqrt(mean_squared_error(y_test, ens_pred)))
    evaluations["GhumoOEnsemble"] = {"r2": round(ens_r2, 4), "mae": round(ens_mae, 2), "rmse": round(ens_rmse, 2)}
    trained_pipelines["GhumoOEnsemble"] = ensemble_pipe
    print(f"  [{'GhumoOEnsemble':22s}] R2={ens_r2:.4f} | MAE=INR {ens_mae:,.2f} | RMSE=INR {ens_rmse:,.2f}")

    # Pick highest R2 winner
    best_name = max(evaluations, key=lambda k: evaluations[k]["r2"])
    best_pipe = trained_pipelines[best_name]
    best_metrics = evaluations[best_name]

    # 5-fold cross validation on winner
    kf = KFold(n_splits=5, shuffle=True, random_state=random_state)
    cv_scores = cross_val_score(best_pipe, X, y, cv=kf, scoring="r2")

    # Permutation feature importance on raw input columns for explainability
    perm = permutation_importance(best_pipe, X_test, y_test, n_repeats=5, random_state=random_state, n_jobs=1)
    feat_importances = sorted(
        [
            {"feature": ALL_FEATURES[i], "importance": round(float(perm.importances_mean[i]), 4)}
            for i in range(len(ALL_FEATURES))
        ],
        key=lambda d: d["importance"],
        reverse=True,
    )

    y_pred_best = best_pipe.predict(X_test)
    residuals = np.abs(y_test.values - y_pred_best)
    margin = float(np.percentile(residuals, 80))

    # Train Multi-Output Category Breakdown Model if breakdown columns exist
    breakdown_pipe = None
    breakdown_r2 = None
    if all(col in df.columns for col in BREAKDOWN_COLUMNS):
        Y_bd = df[BREAKDOWN_COLUMNS]
        Y_bd_train, Y_bd_test = Y_bd.loc[X_train.index], Y_bd.loc[X_test.index]
        breakdown_pipe = Pipeline([
            ("preprocessor", make_preprocessor()),
            ("regressor", MultiOutputRegressor(
                HistGradientBoostingRegressor(max_iter=200, learning_rate=0.07, max_leaf_nodes=31, random_state=random_state)
            )),
        ])
        breakdown_pipe.fit(X_train, Y_bd_train)
        bd_pred = breakdown_pipe.predict(X_test)
        breakdown_r2 = round(float(r2_score(Y_bd_test, bd_pred, multioutput="uniform_average")), 4)
        print(f"  [CategoryBreakdownML   ] Multi-Target Avg R2={breakdown_r2:.4f}")

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_pipe, models_dir / "budget_model.joblib")
    if breakdown_pipe is not None:
        joblib.dump(breakdown_pipe, models_dir / "budget_breakdown_model.joblib")

    meta = {
        "model_name": best_name,
        "r2": best_metrics["r2"],
        "mae": best_metrics["mae"],
        "rmse": best_metrics["rmse"],
        "cv_r2_mean": round(float(np.mean(cv_scores)), 4),
        "cv_r2_std": round(float(np.std(cv_scores)), 4),
        "confidence_margin": round(margin, 2),
        "breakdown_r2": breakdown_r2,
        "training_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "features_used": ALL_FEATURES,
        "feature_importances": feat_importances,
        "training_date": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "all_model_evaluations": evaluations,
    }
    joblib.dump(meta, models_dir / "budget_meta.joblib")
    with open(models_dir / "budget_model_report.json", "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"\nWinner: {best_name} (Test R2={best_metrics['r2']}, 5-Fold CV R2={meta['cv_r2_mean']} +/- {meta['cv_r2_std']})")
    print(f"MAE: INR {best_metrics['mae']:,.2f} | Confidence margin (P80): INR {margin:,.2f}")


def main() -> None:
    root = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description="Train GhumoO Budget Ensemble v3")
    parser.add_argument("--csv", type=str, default="data/trips_v2.csv")
    parser.add_argument("--models-dir", type=str, default="models")
    parser.add_argument("--test-size", type=float, default=0.2)
    parser.add_argument("--random-state", type=int, default=42)
    args = parser.parse_args()

    csv_p = root / args.csv
    if not csv_p.exists():
        csv_p = root / "data/trips.csv"
    train(csv_p, root / args.models_dir, args.test_size, args.random_state)


if __name__ == "__main__":
    main()
