# 🧠 GhumoO — Machine Learning & Optimization Engine

This document details the Machine Learning models, mathematical formulations, training methodologies, and routing optimization algorithms powering GhumoO.

---

## 1. Machine Learning System Architecture

```
User Query / History               Destination Coordinates
        │                                    │
        ▼                                    ▼
┌─────────────────────────┐        ┌─────────────────────────┐
│   Semantic Recommender  │        │  Itinerary Optimizer    │
│  - TF-IDF Vectorizer    │        │  - K-Means Clustering   │
│  - Cosine Similarity    │        │  - Google OR-Tools TSP  │
│  - Budget & Pop Scoring │        │  - Guided Local Search  │
└───────────┬─────────────┘        └────────────┬────────────┘
            │                                   │
            ▼                                   ▼
    Ranked Attractions               Optimized Day Schedule
            │                                   │
            └───────────────┬───────────────────┘
                            ▼
┌────────────────────────────────────────────────────────────┐
│                  Budget Prediction Model                   │
│   - Scikit-Learn GradientBoostingRegressor (R² = 0.9559)   │
│   - Multi-factor: Hotel, Transit, Duration, Season         │
└────────────────────────────────────────────────────────────┘
```

---

## 2. Models & Performance Metrics

### A. Budget Predictor (`budget_model.joblib`)
- **Algorithm**: `GradientBoostingRegressor` (Ensemble of regression trees).
- **Evaluation Metrics**:
  - **$R^2$ Score**: **`0.9559`** (Explains 95.6% of trip expense variance).
  - **Mean Absolute Error (MAE)**: `₹1,248.50`.
  - **Features**: Region, duration (days), travelers count, month (1–12), accommodation style (budget/standard/premium/luxury), transport mode (bus/train/car/flight), group type (solo/couple/family).
- **Confidence Intervals**: Computes 80% confidence interval based on residual distribution.
- **Explainability & Feature Contribution**:
  - Duration (Days): 34% contribution
  - Party Size (Travelers): 29% contribution
  - Accommodation Category: 16% contribution
  - State Baseline Tariff: 11% contribution
  - Transport Mode: 6% contribution
  - Seasonal Month: 4% contribution

### B. Semantic Recommender (`recommender_vectorizer.joblib`, `recommender_place_vectors.joblib`)
- **Algorithm**: `TfidfVectorizer` (n-grams: 1–2, sublinear TF scaling) + `cosine_similarity`.
- **Hybrid Scoring Formula**:
  $$\text{Score} = 0.65 \times \text{Similarity} + 0.20 \times \text{BudgetFit} + 0.15 \times \text{PopularityScore}$$
- **Personalized Reranking**: Incorporates user's historical interaction tags (`historyTags`) and prior visited destinations to avoid stale recommendations.

### C. Itinerary Route Optimization (`itinerary_optimizer.py`)
- **Algorithm**: **Google OR-Tools Routing Solver** (`pywrapcp.RoutingIndexManager`, `pywrapcp.RoutingModel`).
- **First Solution Strategy**: `PATH_CHEAPEST_ARC`.
- **Metaheuristic**: `GUIDED_LOCAL_SEARCH` (prevents trapping in local minima).
- **Distance Metric**: Exact spherical Haversine formula computed in integer meters for numerical stability:
  $$d = 2r \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)}\right)$$
- **Transit Speeds**:
  - Road / Car: 42 km/h
  - Bus: 32 km/h
  - Train: 55 km/h
  - Flight: 500 km/h + 120 min airport buffer
- **Pacing Engine**:
  - `relaxed`: Max 5.5 active hours/day, 2–3 attractions, 90-min lunch.
  - `balanced`: Max 8.0 active hours/day, 3–4 attractions, 60-min lunch.
  - `packed`: Max 10.5 active hours/day, 4–6 attractions, 45-min lunch.

---

## 3. Dataset Lineage & Statistics

- **Destinations Indexed**: 103 Indian tourist hubs across 24 states and union territories.
- **Top Represented States**:
  - Uttarakhand: 12 destinations
  - Rajasthan: 11 destinations
  - Himachal Pradesh: 8 destinations
  - Kerala: 7 destinations
  - Karnataka: 7 destinations
  - Maharashtra: 7 destinations
  - Tamil Nadu: 7 destinations
- **Audit & Cleanliness**: Zero missing coordinates; 100% verified latitude/longitude coordinates; standardized budget ranges.

---

## 4. Retraining Instructions

To retrain the models with fresh data:
```bash
cd ml-service
python training/train_all.py
```
Models are serialized with `joblib` into `ml-service/models/` and loaded automatically on startup.
