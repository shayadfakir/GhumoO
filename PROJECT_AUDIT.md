# GhumoO — Complete Codebase & Security Audit (`PROJECT_AUDIT.md`)

**Audit Date:** 2026-12-05  
**Target Standard:** Production-Ready Full-Stack & Application Security (HENNGE Global Internship Program)  
**Scope:** React/Vite Frontend (`ghumo/`), Express/TypeScript Backend (`server/`), Python FastAPI ML Microservice (`ml-service/`), Docker & Deployment Configs, Test Coverage, and Documentation.

---

## 1. Executive Summary

GhumoO is a substantially developed 3-tier AI travel intelligence platform (React 18 + Express/MongoDB + FastAPI/Scikit-learn/OR-Tools). Core product workflows—destination discovery, budget prediction, OR-Tools itinerary generation, conversational AI assistant, and Pan-India travel guides—are operational.

However, this audit identified **critical gaps in authentication lifecycle security, authorization (IDOR), input validation, automated testing, CI/CD, and Docker production packaging** that must be resolved before production deployment:

1. **Authentication & Session Security:** Single 60-minute JWT stored in `localStorage` (XSS-vulnerable), no refresh token rotation or reuse detection, no server-side session revocation ("logout all devices"), no password reset flow, and hardcoded demo users in memory without `NODE_ENV` gating.
2. **Authorization & IDOR:** `GET /itinerary/:id` lacks authentication and ownership verification; `ObjectId` format validation is missing on `:id` routes; no `requireRole` RBAC middleware exists for admin endpoints.
3. **Input Validation & Backend Architecture:** Routes rely on ad-hoc `typeof` checks instead of Zod schemas; `app.ts` is ~860 lines handling 9 unrelated domains; no `X-Request-Id` correlation, no graceful shutdown (`SIGTERM`/`SIGINT`), and `POST /places/:id/reviews` mutates a local JSON file synchronously.
4. **Testing & CI/CD:** Zero Vitest frontend tests, zero Jest/Supertest backend security/integration tests, zero Python `pytest` tests, and zero `.github/workflows` CI pipelines.
5. **DevOps & Packaging:** `server/Dockerfile` does not copy `server/src/data/*.json` into the runner image, which would break `/catalog`, `/circuits`, and `/guide/destination` inside Docker.
6. **ML Evaluation & README Drift:** `README.md` cites outdated metrics (`R² = 0.9559`, `MAE = ₹1,248.50`) rather than reproduced v3.0 evaluation (`R² = 0.9722`, `MAE = ₹7,709.96` on `trips_v2.csv`), and lacks Precision@K / Recall@K / Coverage / Diversity recommendation evaluation.

---

## 2. Feature Inventory & Classification

| # | Feature | Location | Classification | Audit Notes |
|---|---|---|---|---|
| 1 | **Multi-Day Itinerary Generation** | `server/src/routes/itinerary.ts`, `ml-service/itinerary_optimizer.py` | **Implemented (Needs Improvement)** | OR-Tools TSP + K-Means work well; `GET /itinerary/:id` lacks auth/ownership check (IDOR) and `:id` lacks ObjectId validation. |
| 2 | **Google OR-Tools Route Optimization** | `ml-service/itinerary_optimizer.py`, `server/src/routes/app.ts` | **Fully Implemented and Verified** | Haversine distance matrix + `PATH_CHEAPEST_ARC` + `GUIDED_LOCAL_SEARCH` verified live (`~9ms`). |
| 3 | **Interactive Leaflet Itinerary Editor** | `ghumo/src/components/ItineraryMap.tsx`, `TripResults.tsx` | **Fully Implemented and Verified** | Lock/unlock stops, reorder, regenerate day, and polyline rendering work properly. |
| 4 | **ML Travel Budget Prediction** | `ml-service/train_budget_model.py`, `main.py`, `BudgetCalculator.tsx` | **Implemented (Needs Improvement)** | GradientBoosting (`R²=0.9722`) + Multi-Target breakdown (`R²=0.9106`) verified; README metrics are stale and `ML_EVALUATION.md` is missing. |
| 5 | **Semantic Destination Recommendations** | `ml-service/train_recommender.py`, `main.py` | **Implemented (Needs Improvement)** | Hybrid TF-IDF + 72-dim TruncatedSVD LSA runs cleanly; lacks offline Precision@K, Recall@K, Coverage & Diversity evaluation. |
| 6 | **Personalized Recommendation Reranking** | `server/src/routes/app.ts`, `ml-service/main.py` | **Implemented (Needs Improvement)** | Uses `InteractionModel`, `PreferenceModel`, and `TripModel`; needs integration tests and cold-start metrics. |
| 7 | **Conversational AI Travel Assistant** | `server/src/services/aiAssistant.ts`, `routes/chat.ts` | **Fully Implemented and Verified** | Multi-turn slot filling + deterministic tool calls pass 7/7 tests in `test_chat_complete.ts`. |
| 8 | **User Registration & Authentication** | `server/src/routes/auth.ts`, `utils/jwt.ts`, `middleware/auth.ts` | **Broken / Insecure (Needs Hardening)** | Missing short-lived access tokens, refresh token rotation/reuse detection, session store, logout revocation, password reset, and `HttpOnly` cookies. |
| 9 | **Trip Creation & Management** | `server/src/routes/trips.ts`, `MyTrips.tsx` | **Implemented (Needs Improvement)** | Enforces `userId` ownership in Mongoose queries, but lacks Zod validation, ObjectId validation, pagination, and sorting. |
| 10 | **End-to-End Travel Guide & Reviews** | `server/src/services/travelGuide.ts`, `EndToEndTravelGuide.tsx`, `PlaceDetailsModal.tsx` | **Implemented (Needs Improvement)** | Rich transit, calendar, history, and YT guide; `POST /places/:id/reviews` writes directly to disk JSON and lacks auth/Zod validation. |
| 11 | **Admin ML Insights Dashboard** | `ghumo/src/pages/MlDashboard.tsx`, `app.ts` (`/ml/status`) | **Partially Implemented** | UI works, but `/ml/status` and `/ml/datasets/statistics` have no admin RBAC protection (`requireRole('admin')`). |
| 12 | **Docker & Deployment Config** | `docker-compose.yml`, `server/Dockerfile`, `ml-service/Dockerfile`, `render.yaml` | **Broken / Incomplete** | `server/Dockerfile` omits `src/data/*.json` copy; `docker-compose.yml` lacks healthchecks for `mongodb`/`backend`; no frontend Dockerfile. |
| 13 | **Automated Testing & CI/CD** | `server/scripts/test_*.ts` | **Partially Implemented / Missing** | Only ad-hoc `tsx` scripts exist. Missing Vitest (frontend), Jest/Supertest (backend + security), pytest (ML), and GitHub Actions workflows. |

---

## 3. Detailed Security Vulnerabilities Discovered

| Severity | Issue | Location | Risk & Impact | Planned Fix (Phase 1 & 2) |
|---|---|---|---|---|
| **HIGH** | **JWT stored in `localStorage` without refresh rotation** | `ghumo/src/lib/api.ts` | Any XSS payload can exfiltrate the 60-min bearer token. No refresh rotation or server-side revocation exists. | Issue 15-min access tokens + `HttpOnly`, `SameSite=Lax` refresh cookies with DB-backed rotation, reuse detection, and `tokenVersion`. |
| **HIGH** | **IDOR on `GET /itinerary/:id`** | `server/src/routes/itinerary.ts:249` | Endpoint is unauthenticated and returns any user's itinerary by ObjectId. | Protect with `requireAuth`, validate ObjectId, and enforce `doc.userId === req.user.username` (or admin). |
| **HIGH** | **No Session Revocation / Logout Invalidation / Password Reset** | `server/src/routes/auth.ts`, `models/User.ts` | Compromised tokens stay valid until expiry; users cannot log out from all devices or reset forgotten passwords. | Add `RefreshToken` / `PasswordResetToken` schemas, `tokenVersion` on `UserModel`, `/logout`, `/logout-all`, `/auth/forgot-password`, and `/auth/reset-password`. |
| **MEDIUM** | **Missing ObjectId Validation on `:id` Routes** | `server/src/routes/trips.ts`, `itinerary.ts` | Malformed `:id` triggers Mongoose `CastError` -> `500` error instead of clean `400`. | Add `mongoose.Types.ObjectId.isValid(id)` middleware/helper returning `400 Bad Request`. |
| **MEDIUM** | **Missing RBAC on Admin/ML Telemetry Routes** | `server/src/routes/app.ts` | `/ml/status` and `/ml/datasets/statistics` are publicly exposed without role checks (or clear public/admin separation). | Implement `requireRole("admin")` middleware and protect administrative routes cleanly. |
| **MEDIUM** | **No Zod Schema Validation & Mass Assignment Risk** | `server/src/routes/*.ts` | Manual validation allows unexpected fields, weak bounds checking, and inconsistent 400 error shapes. | Validate all request bodies, queries, and params with Zod schemas (`validateRequest` middleware). |
| **MEDIUM** | **Production Demo Credentials in Memory & Frontend** | `server/src/routes/auth.ts:11`, `LoginPage.tsx` | Hardcoded `admin`/`admin123` active even if `NODE_ENV=production` when DB fails. | Restrict demo seeding strictly to `NODE_ENV !== 'production'`. |
| **LOW** | **Error Message Leakage & Missing Correlation IDs** | `server/src/index.ts`, routes | Inconsistent error payloads and no `X-Request-Id` for security incident tracing. | Standardize `{ ok: false, error: { code, message }, requestId }` format and add request correlation IDs. |

---

## 4. Architecture, Code Quality & Performance Findings

### 4.1 Duplicate / Bloated Code & Unused Dependencies
- **`server/src/routes/app.ts` (~860 lines):** Monolithic route file combining catalog, recommendations, budget proxy, interactions, preferences, hotels, photo uploads, curated circuits, travel guides, and reviews. Needs clean modularization (`catalog.ts`, `mlProxy.ts`, `guide.ts`, `interactions.ts`, `photos.ts`).
- **Unused / Redundant Packages:**
  - `ghumo/package.json` includes both `sonner` and `react-hot-toast` (`react-hot-toast` can be removed if unused, or standardized on `sonner`).
  - `server/package.json` includes `node-fetch` even though Node 20+ provides native global `fetch` (actually used in `app.ts` and `itinerary.ts`).
  - `ghumo/tsconfig.json` disables `strictNullChecks` and `noImplicitAny`, masking runtime crashes like `undefined.toLocaleString()`.

### 4.2 Database & Performance Bottlenecks
- **Missing Compound Indexes:** `TripModel`, `ItineraryModel`, and `InteractionModel` index individual fields (`userId`) without compound indexes like `{ userId: 1, createdAt: -1 }` for sorted user queries.
- **Unpaginated Queries:** `GET /trips`, `GET /itineraries/user/me`, and `GET /catalog` return unbounded arrays without `limit`/`page` pagination, sorting, or filtering support.
- **Disk Mutation in `POST /places/:id/reviews`:** Mutating `places_catalog.json` synchronously (`fs.writeFileSync`) blocks the Node event loop and fails on ephemeral container filesystems; should persist reviews in MongoDB (`ReviewModel`) with seed fallback.
- **Background Job Evaluation (Phase 3 Decision):**
  - Observed latency of `POST /itinerary/generate` and `POST /optimize-itinerary` is **7–100 ms** (with OR-Tools solver bounded to `time_limit=1s`).
  - Introducing mandatory Redis + BullMQ infrastructure for sub-second HTTP inference would add operational overhead without practical necessity unless batch/multi-city sweeps exceed >5s. However, an **in-process async job queue / optional BullMQ-compatible job status API (`/jobs/:id`)** or clean evaluation documenting why synchronous <1s + optional async tracking fits best will be evaluated rigorously in Phase 3.

### 4.3 DevOps & CI/CD Gaps
- **`server/Dockerfile` Bug:** Stage 2 copies `./dist` from builder, but `tsc` does not copy non-TS assets (`src/data/places_catalog.json`, `src/data/curated_circuits.json`). Docker containers will fall back to the 12-place seed unless `COPY src/data ./dist/src/data` (or `src/data`) is explicitly copied.
- **`docker-compose.yml`:** Missing `healthcheck` definitions on `mongodb` and `backend`, and no `depends_on: condition: service_healthy`.
- **Zero CI/CD:** `.github/workflows/` does not exist.

---

## 5. Remediation Roadmap (Phased Execution)

1. **Phase 1 — Advanced Authentication Security:** Short-lived JWT access tokens (15m), refresh token rotation + reuse detection, `RefreshToken` & `PasswordResetToken` models, `HttpOnly` cookie support, `logout` / `logout-all`, `requireRole` RBAC, `NODE_ENV` guard on demo users.
2. **Phase 2 — Application Security Testing (`SECURITY_TESTING.md`):** Automated Jest/Supertest suite verifying Auth, IDOR (`User A` vs `User B`), NoSQL injection, malformed ObjectIds, oversized payloads, rate limiting, CORS, and Helmet headers.
3. **Phase 3 — Background Job Processing Evaluation:** Evaluate workload latency and implement/document lightweight async itinerary job tracking (or BullMQ if Redis is warranted).
4. **Phase 4 — Machine Learning Evaluation (`ML_EVALUATION.md`):** Scientific offline evaluation script computing Precision@K, Recall@K, Coverage, Diversity, Cold-Start, Baseline vs Personalized lift, and Budget MAE/RMSE/R²/CV/Residuals/Feature Importance with honest synthetic data disclosure.
5. **Phase 5 — Backend Engineering Improvements:** Zod validation middleware, modularized routes/services, `X-Request-Id`, pagination/filtering/sorting, MongoDB compound indexes, graceful shutdown, and MongoDB-backed reviews.
6. **Phase 6 — Automated Testing (`TESTING.md`):** Vitest + RTL (frontend), Jest + Supertest (backend), and `pytest` (Python ML service).
7. **Phase 7 — CI/CD & DevOps:** Fix `server/Dockerfile` & `docker-compose.yml`, add `.github/workflows/ci.yml` running lint, typecheck, build, frontend/backend/ML tests, and security checks.
8. **Phase 8 & 9 — Observability, UX Audit & Final Documentation:** Structured logging, latency headers, complete UX check, and syncing all 10 required markdown docs (`PROJECT_STATUS.md`, `SECURITY.md`, `API_DOCUMENTATION.md`, `DEPLOYMENT.md`, `ARCHITECTURE.md`, etc.).
