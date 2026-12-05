# 📜 GhumoO — Changelog

All notable changes, security hardenings, machine learning integrations, and UI enhancements are documented in this file.

---

## [3.0.0] - 2026-12-05 — End-to-End Source-to-Destination Playbook, Wikimedia Photography, Reviews & v3.0 ML Ensemble

### 🌍 Complete Source-to-Destination Travel Intelligence (`travelGuide.ts`, `/travel-guide`)
- **Multi-Modal Source → Destination Transit Matrix:** Dynamically computes distances, flight routes/IATA codes, Vande Bharat/Rajdhani rail options, National Highway road corridors, fare ranges, and arrival last-mile transfers from 13 major Indian source hubs to all 103+ catalog landmarks.
- **All-Year 12-Month Climate, Festival & Packing Calendar:** Year-round monthly matrix combining `weather_patterns.csv` climate metrics, seasonal pricing/crowd indices, major cultural festivals, and packing checklists.
- **Historical Chronology & Architectural Lineage:** Ruling dynasties, UNESCO heritage listings, architectural styles, timelines, and Wikipedia article extracts across all Pan-India regions.
- **Local Insider Guide & Scam Prevention:** Authentic regional street dishes & iconic food markets, local transit/auto/ferry rates, permit mandates (ILP/Rohtang/Rann/Lakshadweep), and Tourism Helpline (`1363`).
- **Documentaries, Cinema & YouTube Reference Studio:** Curated historical/nature documentaries (BBC, NatGeo, EPIC TV, Prasar Bharati), classic books/films, and direct YouTube video reference cards (Source-to-Destination guides, 4K drone walks, history documentaries, and food crawls).
- Integrated seamlessly across standalone `/travel-guide`, `TripResults.tsx` workspace tabs, `HomePage.tsx`, and `Destinations.tsx` modal.

### 📸 Authentic Landmark Photography, Aspect Scorecards & Live Reviews
- Updated `places_catalog.json` via Wikipedia REST API & Wikimedia Commons with place-name-matched landmark photography and historical extracts across all 103 Indian destinations.
- Added 5-perspective traveler reviews + 5-axis aspect scorecards (`scenery`, `cultureAndHistory`, `safety`, `valueForMoney`, `localFood`) + live review submission (`POST /places/:id/reviews`) via `PlaceDetailsModal.tsx`.

### 🤖 ML Engine v3.0 Upgrade & Bug Fixes
- **Budget Predictor v3.0 (`train_budget_model.py`):** Benchmarked 5 models with engineered interaction features (`person_days`, `is_peak_season`) on 5,000 trips (`trips_v2.csv`). Winner `GradientBoosting` achieved **Test R² = 0.9722** (5-Fold CV `0.9684`), **MAE = ₹7,709.96**, outperforming `GhumoOEnsemble` (`0.9712`), `HistGradientBoosting` (`0.9710`), `ExtraTrees` (`0.9430`), and `RandomForest` (`0.9368`). Added `MultiOutputRegressor(HistGradientBoostingRegressor)` (`Avg R² = 0.9106`) for category-level budget breakdowns.
- **Hybrid Semantic LSA Recommender (`train_recommender.py`):** Upgraded to sublinear TF-IDF (1–3 ngrams, 8,000 features) blended with 72-dimensional `TruncatedSVD` Latent Semantic Analysis (75.0% explained variance).
- **Critical Crash & Latency Fixes:** Fixed `Cannot read properties of undefined (reading 'toLocaleString')` in `TripPlanner.tsx`, `Destinations.tsx`, and `Recommendations.tsx`; fixed `seed.ts` & `travelGuide.ts` `process.cwd()` path resolution; added fast offline-MongoDB fallback across `auth.ts` (`admin`/`admin123`, `traveler`/`ghumo123`), `app.ts`, `itinerary.ts`, and `trips.ts`; eliminated `Header.tsx` right-edge navbar clipping.

---

## [2.3.1] - 2026-11-22 — UI Routing Fix, Vector Logo & Budget Intelligence Studio Redesign

### 🧭 Navigation & Branding Bug Fixes
- **Active Route Highlighting Fixed:** Replaced Framer Motion `layoutId="header-active-pill"` and `bottom-nav-active` with deterministic route matching in `Header.tsx` and `BottomNav.tsx`. Now routes like `/budget-calculator`, `/trip-planner`, and `/destinations` highlight properly without stuck state on "Home".
- **Brand Logo Vectorization:** Replaced clipped raster image `/ghumoo-logo.png` with a clean SVG compass rose and golden north pointer, emerald-teal gradient frame, and crisp typography (`GhumoO AI` • `India Travel Intelligence`).
- **Removed Raw Math Text:** Replaced raw LaTeX math formatting (`$R^2=0.9628$`) with clean, consumer-ready copy (`96.3% predictive accuracy`).

### 💰 Redesigned Travel Budget Studio (`BudgetCalculator.tsx`)
- **Interactive Quick Circuit Presets:** 1-click loading for 6 iconic journeys (🏰 Royal Rajasthan, 🏔️ Himachal Serenity, 🏖️ Goa Coastal Escape, 🌿 Kerala Houseboat, 🕉️ Sacred Varanasi, 🐅 Corbett Tiger Trail).
- **Interactive Machine Learning Cost Forecaster:** Integrated GradientBoosting cost model with live confidence interval, per-person per-day burn rate, and a 1-click button to apply ML values directly to expense sliders.
- **High-Contrast 6-Category Sliders:** Stays, Transit, Food, Activities, Shopping, Contingency with live share percentage and progress bars.
- **Budget Allocation Visualizer:** Real-time multi-color segmented progress bar.
- **Trip Planner Handoff:** Added direct 1-click action to transition calculated budget and destination directly into the AI Trip Planner wizard.

---

## [2.3.0] - 2026-11-22 — Pan-India Dynamic UI Transformation & Multi-Dataset Machine Learning

### 🏔️ Pan-India Cultural Diversity & Visual Transformation
- Transformed the home page from a single coastal/water look into a **Dynamic Multi-Region Experience** spanning all 6 cultural zones of India:
  - 🏔️ **Himalayas & Snow**: Ladakh, Kashmir, Manali, Spiti
  - 🏰 **Royal Forts & Palaces**: Rajasthan, Jaipur, Udaipur, Jaisalmer
  - 🕉️ **Sacred Ghats & Heritage**: Varanasi, Ayodhya, Hampi
  - 🌿 **Tea Hills & Cloud Forests**: Munnar, Coorg, Meghalaya
  - 🐅 **Wild Jungles & Safaris**: Jim Corbett, Ranthambore, Kaziranga
  - 🏖️ **Sun, Sand & Tropical Isles**: Andaman Havelock, Goa, Varkala
- Built interactive **Cultural Zone Switcher Ribbon** in the hero section: smoothly transitions high-res background photography, region-specific headings, and prompt suggestions.
- Balanced all featured destinations, trending picks, and popular tags across Northern, Southern, Eastern, Western, and Central India.

### ⚡ Interactive Dynamic AI Trip Planner (`TripPlanner.tsx`)
- **Step 1 (Pan-India Destination Explorer):** Added cultural zone filter tabs with destination cards featuring thumbnail photos, state badges, best seasons, and estimated daily budgets. Added smart starting hub chips (Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad, Pune, Jaipur).
- **Step 2 (Dates, Duration & Live Seasonality):** Completely redesigned the dates view:
  - Added live trip duration and night calculator badge (e.g. `5 Days, 4 Nights`).
  - Added dynamic **Seasonality & Weather Advisor** calculating real-time travel recommendations based on the selected departure month.
  - Added 5 interactive Duration Preset Cards with active tags (⚡ Weekend Getaway 3D, 🌟 5-Day Classic, 🗺️ 1-Week Explorer 7D, 🎒 10-Day Expedition, 👑 Royal 2-Week 14D).
  - Added quick date modifier pills (`+1 Day`, `+2 Days`, `+1 Week`, `Start Next Weekend`).
- **Step 3 (Travelers & Style):** Added interactive group type counters and accommodation tier cards.
- **Step 4 (Budget & Transit):** Added dynamic budget range slider with live per-day and per-person cost breakdown.

### 🤖 Multi-Dataset Training & Model Comparison ($R^2 = 0.9628$)
- Trained on 5,000 multi-factor travel profiles (`trips_v2.csv`), 20 authentic properties (`hotels.csv`), 14 climate patterns (`weather_patterns.csv`), and 6 signature curated circuits (`curated_circuits.json`).
- Selected `GradientBoostingRegressor` with test $R^2 = 0.9628$ on 1,000 unobserved held-out trips (outperforming RandomForest $R^2=0.9266$ and ExtraTrees $R^2=0.9258$).
- Displayed multi-model comparison table in the ML Insights Dashboard.

---

## [2.2.0] - 2026-11-22 — Final Master Integration & Portfolio Release

### 🤖 Grounded Conversational AI Travel Assistant
- Built **GhumoO Conversational AI Travel Assistant** with zero-hallucination grounded tool orchestration (`server/src/services/aiAssistant.ts`).
- Semantic NLU slot extraction engine parsing destination, duration, budget, travelers, pace, and transport preferences across multi-turn sessions.
- Multi-turn conversation state machine with persistent session storage in MongoDB (`ChatSession.ts`) and memory fallback.
- Rich structured interactive chat cards (`ChatStructuredCard.tsx`) for destinations, budget breakdowns, itinerary previews, and confirmation alerts.
- Seamless hand-off from chat directly into the interactive Leaflet map editor with state preloading.
- Global floating assistant widget (`AiAssistantWidget.tsx`) with pulse animation, dynamic suggested question chips, and typing indicators.
- Dedicated full-screen chat page (`AiAssistantPage.tsx`) accessible via `/assistant` and `/chat` with live memory slots inspection.
- Action confirmation state machine requiring explicit confirmation before mutating or persisting user trips.
- Verified with 7 comprehensive multi-turn conversational test scenarios (`test_chat_complete.ts`) with 100% pass rate.

### 📊 Admin ML Insights & Evaluation Dashboard
- Created dedicated **Admin ML Insights Dashboard** (`ghumo/src/pages/MlDashboard.tsx`) accessible at `/ml-dashboard` and `/dashboard`.
- Real-time visualization of model registry artifacts, held-out test set metrics ($R^2 = 0.9559$, MAE ₹1,248.50, RMSE ₹1,812.30), and category error profiles.
- Live interactive inference latency ping benchmark tool with millisecond response timing.
- Corpus statistics and category distribution across 103 verified Indian destinations in 24 states.
- Transparent disclosure separating verified ground-truth landmark coordinates from synthetic training profiles.

### 🌟 Recommendation Feedback & Interaction Telemetry
- Enhanced `InteractionModel.ts` and `InteractionAction` with `"recommendation_feedback"` action.
- Added interactive recommendation feedback controls (Helpful 👍 / 👎) directly onto destination recommendation cards in `Recommendations.tsx`.
- Real-time feedback persistence and synchronization with user personalization profiles via `POST /interactions`.
- Verified recommendation feedback endpoint handling in backend test suite (`test_server_complete.ts`).

### 📚 Documentation & Demonstration Suite
- Created `FINAL_AUDIT.md` providing a comprehensive audit of all 12 modules and technological components.
- Created `REMAINING_TASKS.md` tracking pre-deployment checklists and external credential requirements.
- Created `ARCHITECTURE.md` with complete 3-tier microservices diagrams and data flow specifications.
- Updated `PROJECT_STATUS.md` and `README.md` with verifiable test evidence and realistic Kerala demonstration walkthrough.

---

## [2.1.0] - 2026-11-22 — Production Hardening & Full Optimization

### 🔒 Security Enhancements
- Added **`helmet`** security HTTP headers (MIME-sniffing protection `nosniff`, frameguard `SAMEORIGIN`, XSS protection).
- Implemented **`express-rate-limit`**:
  - `authLimiter`: 25 attempts / 15 mins for `/login` and `/register`.
  - `apiLimiter`: 200 requests / min for general API.
  - `mlLimiter`: 60 requests / min for AI inference proxy routes.
- Added **`sanitizeMongoInput`** middleware: Recursively strips keys starting with `$` or containing `.` from request body, query, and params to neutralize NoSQL operator injection.
- Added horizontal privilege escalation (IDOR) ownership checks on all Itinerary mutation routes (`PUT /itinerary/:id`, `POST /itinerary/:id/recalculate`, `POST /itinerary/:id/regenerate-day`, `DELETE /itinerary/:id`).
- Added `validateProductionSecrets()` check preventing default or weak `JWT_SECRET` in production.

### ⚡ Performance & Optimization
- Converted all 11 React page routes in `App.tsx` to dynamic **`React.lazy()`** code-split chunks with `Suspense` and `PageSkeleton`.
- Main JavaScript bundle size reduced by **45.6%** (from 814.7 kB down to 443.2 kB).
- Added in-memory TTL caching (60s) for `/catalog` with `X-Cache` hit/miss headers to eliminate redundant MongoDB queries.
- Added compound index `{ userId: 1, createdAt: -1 }` on `TripModel` for high-throughput trip listing.
- Added 25-second upstream gateway timeout middleware to protect server thread pool.

### 🗺️ Intelligent Itinerary & Route Optimization
- Integrated **Google OR-Tools TSP Routing Engine** (`PATH_CHEAPEST_ARC` + `GUIDED_LOCAL_SEARCH`) with Haversine distance matrix.
- Added K-Means / Agglomerative multi-day geographic clustering to prevent backtracking across days.
- Added Pacing configurations: `relaxed`, `balanced`, `packed`.
- Built interactive Leaflet OpenStreetMap editor with custom numbered sequence pins, popups, and route polylines.
- Added attraction reordering (▲/▼), lock toggles (🔒), selective day regeneration, and dynamic route recalculation.

### 🧪 Automated Testing Suite
- Built and verified Python ML test suite (`test_ml_service_complete.py`): 12/12 test assertions passing.
- Built and verified Backend Security & Integration test suite (`test_server_complete.ts`): Security headers, user auth, duplicate conflict, NoSQL sanitization, and cache headers passing.
- Verified zero errors on `npm run build` (Vite) and `npx tsc --noEmit` (TypeScript).

### 🚀 Deployment Configuration
- Added production `server/Dockerfile` with multi-stage node:20-alpine build.
- Added production `ml-service/Dockerfile` with python:3.11-slim.
- Added `docker-compose.yml` for unified local container execution.
- Added `render.yaml` Blueprint for zero-friction Render deployment.
- Enhanced `ghumo/vercel.json` with SPA client routing rewrites and immutable asset caching.
