"""
Train a TF-IDF place recommender and persist artifacts with joblib.

Usage:
    python train_recommender.py
    python train_recommender.py --csv data/places.csv
"""

from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer


def _tags_to_text(tags: str) -> str:
    if pd.isna(tags):
        return ""
    return str(tags).replace("|", " ").replace(",", " ")


def build_corpus(df: pd.DataFrame) -> list[str]:
    return [
        f"{row['description']} {_tags_to_text(row['tags'])}".strip().lower()
        for _, row in df.iterrows()
    ]


def train(csv_path: Path, models_dir: Path) -> None:
    df = pd.read_csv(csv_path)
    required = {"id", "name", "description", "tags", "region", "avg_cost", "popularity"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"CSV missing columns: {sorted(missing)}")

    corpus = build_corpus(df)
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        min_df=1,
        max_features=5000,
    )
    place_vectors = vectorizer.fit_transform(corpus)

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(vectorizer, models_dir / "recommender_vectorizer.joblib")
    joblib.dump(place_vectors, models_dir / "recommender_place_vectors.joblib")
    joblib.dump(df.reset_index(drop=True), models_dir / "recommender_places.joblib")

    print(f"Trained recommender on {len(df)} places")
    print(f"  Vocabulary size : {len(vectorizer.vocabulary_)}")
    print(f"  Vector shape    : {place_vectors.shape}")
    print(f"  Saved to        : {models_dir}")


def main() -> None:
    root = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description="Train TF-IDF place recommender")
    parser.add_argument("--csv", type=str, default="data/places.csv")
    parser.add_argument("--models-dir", type=str, default="models")
    args = parser.parse_args()

    train(root / args.csv, root / args.models_dir)


if __name__ == "__main__":
    main()
