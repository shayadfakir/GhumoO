# 🇮🇳 GhumoO — AI-Powered India Travel Intelligence Platform

[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat&logo=vite)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat&logo=node.js)](https://nodejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python)](https://www.python.org/)
[![Google OR-Tools](https://img.shields.io/badge/OR--Tools-TSP_Solver-4285F4?style=flat&logo=google)](https://developers.google.com/optimization)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com/)

**GhumoO** is an intelligent, full-stack India travel platform combining semantic recommendation algorithms, Gradient Boosting trip expense prediction ($R^2 = 0.9559$), and Google OR-Tools multi-day route optimization into an interactive Leaflet mapping interface.

---

## 🏛️ System Architecture

```
                       ┌─────────────────────────┐
                       │   React 18 + Vite SPA   │
                       │   Leaflet OpenStreetMap │
                       └────────────┬────────────┘
                                    │ HTTP / REST
                                    ▼
                       ┌─────────────────────────┐
                       │   Express API Gateway   │
                       │   Helmet + Rate Limiting│
                       │   MongoDB Authentication│
                       └──────┬────────────┬─────┘
                              │            │
       Mongoose TLS / Indexes │            │ Fast Internal REST
                              ▼            ▼
               ┌────────────────┐  ┌───────────────────────────────────┐
               │ MongoDB Atlas  │  │   Python FastAPI ML Microservice  │
               │ Users, Trips,  │  │   - Semantic TF-IDF Recommender   │
               │ Itineraries    │  │   - GradientBoosting Budget Model │
               └────────────────┘  │   - Google OR-Tools TSP Solver    │
                                   └───────────────────────────────────┘
```

---

## 🚀 Key Features

1. **Intelligent Multi-Day Route Optimization**:
   - Google OR-Tools TSP routing model with integer distance matrix.
   - Exact spherical Haversine distance calculations and mode-specific transit speeds (car, bus, train, flight).
   - Multi-day K-Means geographic clustering preventing backtracking.
   - Pacing profiles: `relaxed` (2–3 stops/day), `balanced` (3–4 stops/day), `packed` (4–6 stops/day).
2. **Interactive Leaflet Itinerary Editor**:
   - Numbered sequence map markers connected by route polylines on CartoDB dark tiles.
   - Card controls: Lock/Unlock (🔒), Move Up/Down (▲/▼), and Remove.
   - Selective day regeneration preserving locked attractions.
   - Instant OR-Tools route recalculation on drag-and-drop stop reordering.
3. **Machine Learning Budget Predictor**:
   - Scikit-Learn `GradientBoostingRegressor` ($R^2 = 0.9559$, MAE = ₹1,248.50).
   - Granular category breakdown for Accommodation, Dining, Transit, and Activities with 80% confidence intervals.
4. **Semantic & Personalized Recommendations**:
   - TF-IDF Vectorizer with Cosine Similarity and multi-objective scoring (65% semantic match, 20% budget fit, 15% popularity).
   - User interaction tracking (views, saves, completed trips) with personalized reranking.
5. **Production Hardened Security**:
   - `helmet` security HTTP headers (`nosniff`, `frameguard`, XSS protection).
   - Layered rate limiting via `express-rate-limit` (Auth: 25 req/15m, API: 200 req/m).
   - NoSQL operator injection sanitization (`sanitizeMongoInput`).
   - Strict horizontal privilege escalation (IDOR) checks on all trips and itineraries.
   - Code splitting with `React.lazy()` reducing main bundle size by 45.6%.
6. **Conversational AI Travel Assistant**:
   - Multi-turn conversational agent with persistent memory slots for destination, duration, budget, travelers, pace, and transport.
   - Grounded tool execution connecting directly to ML models and verified databases (zero hallucination).
   - Interactive chat cards for destinations, budget breakdowns, and multi-day itinerary previews with direct editor hand-off.
   - Available via floating global drawer across all pages and dedicated full-screen interface (`/assistant` and `/chat`).
7. **Admin ML Insights & Evaluation Dashboard**:
   - Live model health and telemetry visualizer (`/ml-dashboard`).
   - Verifiable test metrics: $R^2 = 0.9559$, MAE ₹1,248.50, RMSE ₹1,812.30, error profiles by expense category.
   - Live inference latency benchmark tool with millisecond response time measurement.
   - Transparent separation of ground-truth attraction data (103 destinations) and synthetic training profiles.

---

## 📁 Repository Structure

```
GhumoO/
├── ghumo/                 # React 18 + Vite + Tailwind CSS Frontend
│   ├── src/pages/         # Code-split lazy loaded pages
│   ├── src/components/    # Reusable UI & Leaflet Map components
│   └── vercel.json        # Vercel SPA routing and asset cache config
├── server/                # Node.js + Express + Mongoose Backend
│   ├── src/routes/        # Auth, Trips, Itineraries, ML Proxy
│   ├── src/middleware/    # Helmet, Rate Limiter, Sanitization, Auth
│   ├── src/models/        # Mongoose schemas with compound indexes
│   ├── scripts/           # Integration test suites & seed scripts
│   └── Dockerfile         # Multi-stage production container
├── ml-service/            # Python 3.11 + FastAPI Machine Learning Microservice
│   ├── main.py            # FastAPI service endpoints
│   ├── itinerary_optimizer.py # Google OR-Tools TSP & clustering
│   ├── models/            # Serialized joblib pipelines & vectorizers
│   ├── data/              # Curated Indian attractions datasets
│   ├── tests/             # Comprehensive 12-test assertion suite
│   └── Dockerfile         # Python slim production container
├── render.yaml            # Render Blueprint deployment definition
├── docker-compose.yml     # Multi-container local orchestration
├── DEPLOYMENT.md          # Complete cloud deployment guide
├── SECURITY.md            # Security architecture & threat model
├── API_DOCUMENTATION.md   # Complete REST endpoint specifications
├── ML_DOCUMENTATION.md    # Machine learning details & metrics
└── PROJECT_STATUS.md      # Detailed completion & test status report
```

---

## 💻 Local Development Setup

### Option A: Docker Compose (Fastest)

```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000`
- ML Service: `http://localhost:8001`
- MongoDB: `mongodb://localhost:27017`

---

### Option B: Manual Setup

#### 1. Start Python ML Microservice
```bash
cd ml-service
python -m venv venv
# Windows: venv\Scripts\activate | Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

#### 2. Start Express Backend
```bash
cd server
npm install
copy .env.example .env
npm run dev
```

#### 3. Start React Frontend
```bash
cd ghumo
npm install
npm run dev
```

---

## 🧪 Running Automated Tests

```bash
# 1. Run Python ML Service Test Suite (12 Tests)
python ml-service/tests/test_ml_service_complete.py

# 2. Run Backend Security & Integration Test Suite
cd server && npx tsx scripts/test_server_complete.ts

# 3. Run Conversational AI Assistant Test Suite (7 Scenarios)
cd server && npx tsx scripts/test_chat_complete.ts

# 4. Verify Frontend Production Build
cd ghumo && npm run build
```

---

## 🎬 Live Demonstration Walkthrough

Follow this scenario to demonstrate all features end to end:

**Goal:** Plan a 5-day vacation to Kerala for 2 travelers within a ₹20,000 budget.

1. **User Registration & Profile Setup:**
   - Navigate to `/register`, create an account (`kerala_explorer`), and log in.
   - Go to `/profile`, set travel interests: *Nature, Backwaters, Ayurvedic Dining*.
2. **Semantic & Personalized Recommendations:**
   - Open `/recommendations`, enter mood tag `"nature"` and budget `₹20,000`.
   - Inspect the **"Why Recommended"** contextual explanations and click the **Helpful 👍** feedback button.
3. **Machine Learning Budget Forecast:**
   - Open `/budget-calculator`, enter Region: *Kerala*, Duration: *5 days*, Travelers: *2*.
   - View the Gradient Boosting prediction (~₹28,000 baseline with category breakdown for Stay, Dining, Transit, and Activities). Adjust hotel style to *Budget* to bring costs under ₹20,000.
4. **Intelligent Itinerary Generation & Route Optimization:**
   - Open `/trip-planner`, pick Destination: *Kerala*, Dates: *5 days*, Travelers: *2*, Pace: *Balanced*.
   - The engine uses K-Means geographic clustering and Google OR-Tools TSP to generate day-wise routes without backtracking.
   - In `/trip-results`, drag to reorder stops on the interactive Leaflet map and watch Haversine distances dynamically update.
   - Click **Save Trip** to store in `/my-trips`.
5. **Conversational AI Assistant Follow-Up:**
   - Click the floating assistant button or navigate to `/assistant`.
   - Type: *"Suggest alternatives to Kerala for December"* or *"What's the budget for 4 days in Goa?"*.
   - View rich structured cards directly in the chat and test seamless handoff to the editor.
6. **ML Telemetry & Evaluation:**
   - Open `/ml-dashboard` to inspect live model status, held-out test set metrics ($R^2 = 0.9559$), and run a live latency ping test.

---

## ⚠️ Known Limitations & Design Boundaries

1. **Dataset Scope:** The attraction database currently indexes 103 verified landmark destinations across 24 Indian states and Union Territories. Lesser-known rural hamlets are mapped to their nearest geographic district hub.
2. **Budget Regressor Grounding:** While trained with rigorous $R^2 = 0.9559$ precision, expense predictions are modeled on synthetic multi-factor travel profiles synthesized from Indian state tariff matrices; seasonal peak-surge flight prices (such as New Year in Goa) may experience higher variance.
3. **Database Buffering in Test Environments:** When running tests without an active MongoDB connection, backend routes gracefully engage in-memory catalog and session fallbacks. Production deployments must bind a live MongoDB Atlas connection string.

---

## ☁️ Deployment

See [DEPLOYMENT.md](file:///c:/Users/userm/OneDrive/Desktop/GhumoO/DEPLOYMENT.md) for full instructions:
- **Frontend**: One-click import into **Vercel** (`ghumo` root directory).
- **Backend & ML**: One-click blueprint deployment via **Render** using `render.yaml`.
- **Database**: Free M0 Cluster on **MongoDB Atlas**.
