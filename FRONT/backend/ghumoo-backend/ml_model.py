"""
Travel recommendation scoring — easy-to-follow ML plus simple rules.

1) Content match (main “ML” part)
   We turn each destination into one text blob (name + description + tags) and use
   `TfidfVectorizer` + cosine similarity against the user’s mood sentence.
   That is standard information-retrieval ML: TF‑IDF turns words into numbers,
   cosine similarity measures “how close” the mood text is to each place.

2) Budget & popularity & history stay as simple transparent formulas so rankings
   still make sense when you explain the demo.

Final rank uses combined score (higher = better). Listing order is deterministic.
"""

from __future__ import annotations

from typing import Any, Dict, List, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Mood hints — still used for `matched_tags` in the API (explainable “keywords”).
MOOD_TO_TAGS: Dict[str, List[str]] = {
    "spiritual": ["spiritual", "temple", "pilgrimage"],
    "temple": ["temple", "spiritual", "pilgrimage"],
    "history": ["heritage", "history", "unesco"],
    "heritage": ["heritage", "unesco", "caves"],
    "nature": ["nature", "hill", "waterfall", "scenic"],
    "family": ["family", "easy", "popular"],
    "budget": ["budget", "affordable"],
    "adventure": ["trek", "trail", "adventure"],
    "relax": ["calm", "easy", "nature"],
}


def intent_tags(mood: str) -> List[str]:
    mood_key = mood.strip().lower()
    for key in MOOD_TO_TAGS:
        if key in mood_key:
            return MOOD_TO_TAGS[key]
    words = [w for w in mood_key.replace(",", " ").split() if w]
    tags: List[str] = []
    for w in words:
        if w in MOOD_TO_TAGS:
            tags.extend(MOOD_TO_TAGS[w])
    return tags or ["popular"]


def _place_document(place: Dict[str, Any]) -> str:
    parts = [
        str(place.get("name", "")),
        str(place.get("description", "")),
        " ".join(str(t) for t in place.get("tags", [])),
    ]
    return " ".join(p for p in parts if p)


def _tfidf_cosine_similarities(catalog: List[Dict[str, Any]], mood: str) -> np.ndarray:
    """
    Cosine similarity between the mood query and each catalog document.
    Values are clipped to [0, 1] for stable blending with other score parts.
    """
    n = len(catalog)
    if n == 0:
        return np.array([])
    corpus = [_place_document(p) for p in catalog]
    # English stop words only — catalog is mostly English; names still carry signal.
    vectorizer = TfidfVectorizer(
        max_features=2000,
        stop_words="english",
        ngram_range=(1, 2),
        min_df=1,
        lowercase=True,
    )
    doc_matrix = vectorizer.fit_transform(corpus)
    query_matrix = vectorizer.transform([mood.strip()])
    sims = cosine_similarity(query_matrix, doc_matrix).flatten()
    return np.clip(sims.astype(float), 0.0, 1.0)


def _tag_score(place_tags: List[str], target_tags: List[str]) -> Tuple[float, List[str]]:
    pset = {t.lower() for t in place_tags}
    tset = {t.lower() for t in target_tags}
    matched = list(pset.intersection(tset))
    score = 0.0
    if tset:
        score = (len(matched) / len(tset)) * 40.0
    return score, matched


def _budget_score(place_budget: int, user_budget: int) -> float:
    diff = abs(place_budget - user_budget)
    if user_budget <= 0:
        return 10.0 if diff == 0 else 0.0
    ratio = max(0.0, 1.0 - (diff / float(user_budget)))
    return ratio * 35.0


def _popularity_score(popularity: int) -> float:
    pop = min(max(popularity, 0), 100)
    return (pop / 100.0) * 15.0


def recommend_places(
    catalog: List[Dict[str, Any]],
    budget: int,
    mood: str,
    history_tags: List[str] | None = None,
) -> List[Dict[str, Any]]:
    """
    Blend TF‑IDF content similarity with budget fit, popularity, and light history bonus.

    Weight intuition (for demos):
      ~45  TF‑IDF cosine (what the user said vs what we know about the place)
      ~35  budget proximity
      ~15  popularity baseline
      ~10  history overlap bonus (optional)
    """
    tags = intent_tags(mood)
    htags = {t.lower() for t in (history_tags or [])}
    sims = _tfidf_cosine_similarities(catalog, mood)

    ranked: List[Dict[str, Any]] = []
    for idx, place in enumerate(catalog):
        ml_part = float(sims[idx]) * 45.0 if len(sims) else 0.0
        _, matched = _tag_score(place.get("tags", []), tags)
        b_score = _budget_score(int(place.get("budget", 0)), int(budget))
        p_score = _popularity_score(int(place.get("popularity", 0)))

        if htags:
            overlap = len({t.lower() for t in place.get("tags", [])}.intersection(htags))
            h_bonus = min(10.0, (overlap / max(1, len(htags))) * 10.0)
        else:
            h_bonus = 0.0

        score = round(ml_part + b_score + p_score + h_bonus, 4)
        item = dict(place)
        item["score"] = score
        item["matched_tags"] = matched
        item["history_bonus"] = round(h_bonus, 4)
        ranked.append(item)

    ranked.sort(key=lambda x: (-x["score"], -x.get("popularity", 0), x.get("id", 0)))
    return ranked


# ---------------------------
# Hotels recommendation (rule-based + amenities — easy to extend with TF‑IDF later)
# ---------------------------

STYLE_TO_AMENITIES: Dict[str, List[str]] = {
    "luxury": ["pool", "gym", "spa", "restaurant"],
    "budget": ["wifi", "ac", "parking"],
    "family": ["restaurant", "wifi", "parking", "pool"],
    "premium": ["pool", "restaurant", "wifi"],
    "standard": ["wifi", "ac"],
}


def _amenity_score(amenities: List[str], desired: List[str]) -> float:
    a = {s.lower() for s in amenities}
    d = {s.lower() for s in desired}
    if not d:
        return 0.0
    return (len(a.intersection(d)) / len(d)) * 40.0


def _rating_score(rating: float) -> float:
    r = max(0.0, min(5.0, float(rating)))
    return (r / 5.0) * 20.0


def recommend_hotels(
    hotels: List[Dict[str, Any]],
    budget: int,
    style: str | None = None,
    history_tags: List[str] | None = None,
) -> List[Dict[str, Any]]:
    desired = STYLE_TO_AMENITIES.get((style or "").strip().lower(), [])
    htags = {t.lower() for t in (history_tags or [])}

    ranked: List[Dict[str, Any]] = []
    for h in hotels:
        style_score = _amenity_score(h.get("amenities", []), desired)
        diff = abs(int(h.get("avgCostPerNight", 0)) - int(budget))
        if budget <= 0:
            b_score = 10.0 if diff == 0 else 0.0
        else:
            b_score = max(0.0, 1.0 - (diff / float(budget))) * 40.0
        r_score = _rating_score(float(h.get("rating", 0.0)))
        if htags:
            style_words = [style] if style else []
            overlap = len(set(style_words).intersection(htags))
            h_bonus = min(10.0, (overlap / max(1, len(htags))) * 10.0)
        else:
            h_bonus = 0.0
        score = round(style_score + b_score + r_score + h_bonus, 4)
        item = dict(h)
        item["score"] = score
        item["matched_style_amenities"] = list(
            {s.lower() for s in h.get("amenities", [])} & {s.lower() for s in desired}
        )
        item["history_bonus"] = round(h_bonus, 4)
        ranked.append(item)

    ranked.sort(key=lambda x: (-x["score"], -x.get("rating", 0.0), x.get("id", 0)))
    return ranked
