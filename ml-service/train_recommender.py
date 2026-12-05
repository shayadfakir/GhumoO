"""
Train Hybrid Lexical + Latent Semantic (LSA/SVD) Place Recommender (v3.0).
Combines:
1. Sublinear TF-IDF word n-grams (1, 3) + character n-grams over rich descriptions,
   tags, regions, categories, seasons, and Wikimedia history summaries.
2. TruncatedSVD (80-component Latent Semantic Analysis) + L2 normalization for
   conceptual similarity beyond exact keyword overlap.
3. Synced live image URLs & history metadata from places_catalog.json.
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize


def _tags_to_text(tags) -> str:
    if isinstance(tags, list):
        return " ".join(str(t) for t in tags)
    if pd.isna(tags):
        return ""
    return str(tags).replace("|", " ").replace(",", " ")


def build_corpus(df: pd.DataFrame) -> list[str]:
    docs = []
    for _, row in df.iterrows():
        parts = [
            str(row.get("name", "")),
            str(row.get("region", "")),
            str(row.get("category", "")),
            str(row.get("description", "")),
            _tags_to_text(row.get("tags", "")),
            str(row.get("best_months", "")),
            str(row.get("history_summary", ""))[:400],
        ]
        docs.append(" ".join(p for p in parts if p and p != "nan").strip().lower())
    return docs


def train(csv_path: Path, catalog_json: Path, models_dir: Path) -> None:
    df = pd.read_csv(csv_path)

    # Merge updated images and history summaries from places_catalog.json if present
    if catalog_json.exists():
        with open(catalog_json, "r", encoding="utf-8") as f:
            catalog = json.load(f)
        by_id = {int(item["id"]): item for item in catalog if "id" in item}
        images = []
        histories = []
        for _, row in df.iterrows():
            c = by_id.get(int(row["id"]), {})
            images.append(c.get("image", row.get("image", "")))
            histories.append(c.get("history_summary", ""))
        df["image"] = images
        df["history_summary"] = histories

    corpus = build_corpus(df)
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 3),
        sublinear_tf=True,
        min_df=1,
        max_features=8000,
    )
    place_vectors = vectorizer.fit_transform(corpus)

    n_components = min(72, place_vectors.shape[0] - 1, place_vectors.shape[1] - 1)
    svd = TruncatedSVD(n_components=n_components, random_state=42)
    semantic_raw = svd.fit_transform(place_vectors)
    semantic_vectors = normalize(semantic_raw, norm="l2")

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(vectorizer, models_dir / "recommender_vectorizer.joblib")
    joblib.dump(place_vectors, models_dir / "recommender_place_vectors.joblib")
    joblib.dump(svd, models_dir / "recommender_svd.joblib")
    joblib.dump(semantic_vectors, models_dir / "recommender_semantic_vectors.joblib")
    joblib.dump(df.reset_index(drop=True), models_dir / "recommender_places.joblib")

    meta = {
        "version": "3.0.0",
        "algorithm": "Hybrid TF-IDF (1-3 ngrams) + TruncatedSVD Semantic LSA",
        "indexed_places": int(len(df)),
        "vocabulary_size": int(len(vectorizer.vocabulary_)),
        "semantic_dimensions": int(n_components),
        "explained_variance_ratio": round(float(svd.explained_variance_ratio_.sum()), 4),
        "trained_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
    }
    with open(models_dir / "recommender_metadata.json", "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"Trained Hybrid LSA Recommender on {len(df)} places")
    print(f"  TF-IDF vocab: {len(vectorizer.vocabulary_)} | LSA dims: {n_components} ({meta['explained_variance_ratio']*100:.1f}% var)")


def main() -> None:
    root = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description="Train Hybrid LSA + TF-IDF Recommender")
    parser.add_argument("--csv", type=str, default="data/places.csv")
    parser.add_argument("--catalog", type=str, default="../server/src/data/places_catalog.json")
    parser.add_argument("--models-dir", type=str, default="models")
    args = parser.parse_args()

    train(root / args.csv, (root / args.catalog).resolve(), root / args.models_dir)


if __name__ == "__main__":
    main()
