"""
GhumoO — Upgraded Semantic Recommender Trainer v2
==================================================
Trains an enhanced place recommendation system.

Two modes (auto-detected):

MODE A — Sentence-BERT (best quality):
  Requires: pip install sentence-transformers
  Uses: paraphrase-MiniLM-L6-v2
  Encodes semantic meaning — understands "peaceful mountains" ≈ "calm hill retreat"

MODE B — Enhanced TF-IDF (always works, no extra install):
  Uses enhanced corpus: description + tags + region + category
  ngram_range=(1,3), max_features=15000
  Better than v1 TF-IDF which used only description + tags

Auto-select: uses BERT if sentence-transformers installed, else TF-IDF.

Run:
    python data_pipeline/train_recommender_v2.py
    python data_pipeline/train_recommender_v2.py --mode bert
    python data_pipeline/train_recommender_v2.py --mode tfidf
    python data_pipeline/train_recommender_v2.py --csv data/places.csv
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "models"
DATA_DIR = ROOT / "data"


def normalize_tags(tags_raw: str) -> str:
    """Convert any tag separator to space-separated lowercase."""
    if pd.isna(tags_raw) or not str(tags_raw).strip():
        return ""
    return str(tags_raw).replace("|", " ").replace(",", " ").replace(";", " ").lower().strip()


def build_corpus(df: pd.DataFrame) -> list[str]:
    """
    Build enriched text corpus for vectorization.
    Repeats important fields to give them more weight.
    """
    texts = []
    for _, row in df.iterrows():
        name = str(row.get("name", "")).strip()
        desc = str(row.get("description", "")).strip()
        tags = normalize_tags(str(row.get("tags", "")))
        region = str(row.get("region", "")).strip().lower()
        category = str(row.get("category", "")).strip().lower()
        best_months = str(row.get("best_months", "")).strip().lower()

        # Repeat tags and name for higher weighting
        text = f"{desc} {tags} {tags} {region} {category} {name} {best_months}"
        texts.append(text.strip().lower())
    return texts


def try_sentence_bert(texts: list[str]) -> np.ndarray | None:
    """Try to encode texts with Sentence-BERT. Returns None if not installed."""
    try:
        from sentence_transformers import SentenceTransformer
        print("  sentence-transformers found — using paraphrase-MiniLM-L6-v2")
        print("  (First run will download ~90MB model — this is normal)")
        model = SentenceTransformer("paraphrase-MiniLM-L6-v2")
        embeddings = model.encode(texts, show_progress_bar=True, batch_size=32)
        return np.array(embeddings, dtype=np.float32)
    except ImportError:
        return None


def train_tfidf(corpus: list[str], df: pd.DataFrame, models_dir: Path) -> dict:
    """Train enhanced TF-IDF recommender."""
    from sklearn.feature_extraction.text import TfidfVectorizer

    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 3),
        min_df=1,
        max_features=15000,
        sublinear_tf=True,  # Better weighting for long documents
    )
    place_vectors = vectorizer.fit_transform(corpus)

    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(vectorizer, models_dir / "recommender_vectorizer.joblib")
    joblib.dump(place_vectors, models_dir / "recommender_place_vectors.joblib")
    joblib.dump(df.reset_index(drop=True), models_dir / "recommender_places.joblib")

    return {
        "mode": "tfidf",
        "vocabulary_size": len(vectorizer.vocabulary_),
        "vector_shape": list(place_vectors.shape),
        "ngram_range": "(1, 3)",
        "max_features": 15000,
    }


def train_bert(corpus: list[str], df: pd.DataFrame, embeddings: np.ndarray,
               models_dir: Path) -> dict:
    """Save BERT embeddings and metadata."""
    from sklearn.feature_extraction.text import TfidfVectorizer

    models_dir.mkdir(parents=True, exist_ok=True)

    # Save BERT embeddings
    np.save(str(models_dir / "semantic_embeddings.npy"), embeddings)
    joblib.dump(df.reset_index(drop=True), models_dir / "recommender_places.joblib")

    # Also train TF-IDF as fallback for the query encoder
    # (we still need to encode user queries at inference time)
    vectorizer = TfidfVectorizer(
        stop_words="english", ngram_range=(1, 2), max_features=10000
    )
    place_vectors = vectorizer.fit_transform(corpus)
    joblib.dump(vectorizer, models_dir / "recommender_vectorizer.joblib")
    joblib.dump(place_vectors, models_dir / "recommender_place_vectors.joblib")

    return {
        "mode": "bert",
        "embedding_model": "paraphrase-MiniLM-L6-v2",
        "embedding_dim": embeddings.shape[1],
        "num_places": embeddings.shape[0],
        "tfidf_fallback_saved": True,
    }


def compute_offline_metrics(df: pd.DataFrame) -> dict:
    """
    Basic offline sanity checks for the recommender.
    Not real user-based evaluation — just corpus statistics.
    """
    return {
        "total_places": len(df),
        "avg_description_length": float(df["description"].str.len().mean()),
        "states_covered": int(df["region"].nunique()),
        "avg_tags_per_place": float(
            df["tags"].fillna("").apply(lambda t: len(str(t).split("|"))).mean()
        ),
        "note": "Offline evaluation on synthetic interactions only. Not validated on real user data.",
    }


def train(csv_path: Path, models_dir: Path, mode: str) -> None:
    print(f"\nLoading places from {csv_path}...")
    df = pd.read_csv(csv_path)
    print(f"  Loaded: {len(df)} places from {df['region'].nunique()} states/regions")

    # Validate required columns
    required = {"id", "name", "description", "tags", "region", "avg_cost", "popularity"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"CSV missing required columns: {sorted(missing)}")

    # Build text corpus
    print("\nBuilding text corpus...")
    corpus = build_corpus(df)
    print(f"  Corpus built: {len(corpus)} documents")
    print(f"  Sample: '{corpus[0][:100]}...'")

    # Determine mode
    effective_mode = mode
    bert_embeddings = None

    if mode in ("bert", "auto"):
        bert_embeddings = try_sentence_bert(corpus)
        if bert_embeddings is not None:
            effective_mode = "bert"
        elif mode == "bert":
            print("  ⚠ sentence-transformers not installed. Install with: pip install sentence-transformers")
            print("  Falling back to TF-IDF mode.")
            effective_mode = "tfidf"
        else:
            print("  sentence-transformers not found — using enhanced TF-IDF mode")
            effective_mode = "tfidf"

    print(f"\nTraining recommender in {effective_mode.upper()} mode...")

    if effective_mode == "bert" and bert_embeddings is not None:
        mode_meta = train_bert(corpus, df, bert_embeddings, models_dir)
    else:
        mode_meta = train_tfidf(corpus, df, models_dir)

    # Offline metrics
    offline_metrics = compute_offline_metrics(df)

    # Save metadata
    metadata = {
        "training_date": datetime.now().isoformat(),
        "num_places": len(df),
        "states_covered": int(df["region"].nunique()),
        "corpus_size": len(corpus),
        **mode_meta,
        "offline_metrics": offline_metrics,
        "data_note": "Trained on curated + (optionally) Wikidata places. Semantic quality depends on description richness.",
    }
    meta_path = models_dir / "recommender_metadata.json"
    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\nResults:")
    print(f"  Mode            : {effective_mode.upper()}")
    print(f"  Places indexed  : {len(df)}")
    print(f"  States covered  : {df['region'].nunique()}")
    if effective_mode == "tfidf":
        print(f"  Vocabulary size : {mode_meta.get('vocabulary_size', '?')}")
    elif effective_mode == "bert":
        print(f"  Embedding dim   : {mode_meta.get('embedding_dim', '?')}")

    print(f"\n✓ Saved vectorizer      → {models_dir / 'recommender_vectorizer.joblib'}")
    print(f"✓ Saved place vectors   → {models_dir / 'recommender_place_vectors.joblib'}")
    print(f"✓ Saved places dataframe→ {models_dir / 'recommender_places.joblib'}")
    if effective_mode == "bert":
        print(f"✓ Saved BERT embeddings → {models_dir / 'semantic_embeddings.npy'}")
    print(f"✓ Saved metadata        → {meta_path}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Train GhumoO recommender v2")
    parser.add_argument("--csv", type=str, default="data/places.csv")
    parser.add_argument("--models-dir", type=str, default="models")
    parser.add_argument("--mode", choices=["auto", "bert", "tfidf"], default="auto",
                        help="auto: use BERT if available, else TF-IDF")
    args = parser.parse_args()

    csv_path = ROOT / args.csv
    if not csv_path.exists():
        raise FileNotFoundError(
            f"{csv_path} not found.\n"
            "Run: python data_pipeline/places_dataset.py"
        )

    train(csv_path, ROOT / args.models_dir, args.mode)


if __name__ == "__main__":
    main()
