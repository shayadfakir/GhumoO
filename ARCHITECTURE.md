# 🏗️ GhumoO — System Architecture & Technical Specifications

> **Architecture Style:** 3-Tier Distributed Microservices + Grounded AI Agent  
> **Target Cloud Topology:** Vercel (SPA Frontend) + Render / Containers (Express Backend & Python ML Microservice) + MongoDB Atlas  

---

## 1. High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT TIER                                    │
│  React 18 + TypeScript + Vite + Tailwind CSS + Leaflet.js + Framer Motion  │
│                                                                             │
│  ┌────────────────────┐  ┌──────────────────────┐  ┌─────────────────────┐  │
│  │   Trip Planner     │  │  Budget Calculator   │  │  Itinerary Editor   │  │
│  │   (Multi-Step)     │  │  (Interactive Cat.)  │  │  (Leaflet Drag Map) │  │
│  └────────────────────┘  └──────────────────────┘  └─────────────────────┘  │
│  ┌────────────────────┐  ┌──────────────────────┐  ┌─────────────────────┐  │
│  │  ML Insights Dash  │  │  Recommendations UI  │  │ AI Assistant Drawer │  │
│  │  (/ml-dashboard)   │  │  (Feedback & Cards)  │  │ (Floating / Page)   │  │
│  └────────────────────┘  └──────────────────────┘  └─────────────────────┘  │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ HTTPS REST / JSON
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY & BACKEND                             │
│                  Node.js / Express Server (server/)                         │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Security Middleware: Helmet, CORS, Rate Limiters, NoSQL Sanitizer     │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Routers: /auth, /catalog, /recommend, /itinerary, /trips, /chat       │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Conversational NLU Orchestrator: Multi-Turn Slot Extractor & Tools    │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ In-Memory Caching Layer: Static Catalog (60s TTL)                     │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└───────────────────────┬───────────────────────────────┬─────────────────────┘
                        │                               │
                        ▼ Internal HTTP / JSON          ▼ Mongoose ODM
┌──────────────────────────────────────────────┐ ┌────────────────────────────┐
│              ML MICROSERVICE                 │ │       DATABASE TIER        │
│          Python 3.13 / FastAPI               │ │       MongoDB Atlas        │
│                                              │ │                            │
│ ┌──────────────────────────────────────────┐ │ │ ┌────────────────────────┐ │
│ │ Model Registry (Loaded Once at Startup)  │ │ │ │ Users & Passwords      │ │
│ ├──────────────────────────────────────────┤ │ │ ├────────────────────────┤ │
│ │ 1. TF-IDF Semantic Attraction Matcher    │ │ │ │ Places Catalog (103)   │ │
│ │ 2. GradientBoosting Budget Regressor     │ │ │ ├────────────────────────┤ │
│ │    (R² = 0.9559, Test MAE = ₹1,248.50)   │ │ │ │ User Interactions      │ │
│ │ 3. Google OR-Tools TSP Routing Engine    │ │ │ │ (Views, Saves, Feedback)│ │
│ │ 4. K-Means Geographic Daily Clustering   │ │ │ ├────────────────────────┤ │
│ └──────────────────────────────────────────┘ │ │ │ Planned & Saved Trips  │ │
│                                              │ │ ├────────────────────────┤ │
│ Artifacts: recommender_*.joblib,             │ │ │ Chat Sessions & Slots  │ │
│ budget_model.joblib, places_india.csv        │ │ └────────────────────────┘ │
└──────────────────────────────────────────────┘ └────────────────────────────┘
```

---

## 2. Component Breakdown

### A. Frontend Tier (`ghumo/`)
- **Responsive Presentation:** Glassmorphic modern dark-mode aesthetic with accessible color contrasts.
- **Client-Side Routing:** React Router v6 with code-splitting lazy imports (`HomePage`, `TripPlanner`, `BudgetCalculator`, `Destinations`, `Recommendations`, `MyTrips`, `Profile`, `TripResults`, `AiAssistantPage`, `MlDashboard`).
- **State Management:** React Context (`AppContext.tsx`) with localStorage session binding.
- **Visual Mapping:** Leaflet.js with interactive markers, polylines, reorderable stops, and distance recalculations.

### B. Backend Tier (`server/`)
- **Authentication:** JWT access tokens signed with HMAC-SHA256 and expiration.
- **Defense in Depth:** Helmet headers, parameterized Mongoose queries, recursive NoSQL query injection sanitization, rate limiting on auth endpoints (25 requests/15m) and general API (200 requests/minute).
- **Service Integration:** Resilient proxy calling FastAPI ML endpoints with automatic 12-second abort timeouts and rule-based fallbacks.
- **Conversational Assistant:** Session store tracking cumulative slots (destination, duration, budget, travelers, pace, transport) with zero-hallucination tool calling.

### C. Machine Learning Microservice (`ml-service/`)
- **In-Memory Lifespan Cache:** All models loaded once at FastAPI startup (`lifespan`), avoiding per-request I/O latency.
- **Semantic Recommender:** TF-IDF vectorizer (sublinear term frequency, 512 dimensions) computing cosine similarity across attraction descriptions and tags.
- **Budget Predictor:** `GradientBoostingRegressor` evaluating 9 features (region base tariff, duration, travelers, month, hotel style, transport mode, food, group type, destination count).
- **Itinerary Optimizer:** Google OR-Tools Routing Model (`PATH_CHEAPEST_ARC` + `GUIDED_LOCAL_SEARCH`) running over integer-scaled spherical Haversine distance matrices.
