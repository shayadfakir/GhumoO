# 📡 GhumoO — REST API & Microservice Documentation

The platform architecture features an **Express Backend Gateway** (port `8000`) and a high-performance **FastAPI ML Microservice** (port `8001`).

---

## 1. Express Backend Endpoints

### 🔐 Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/register` | Public | Register new user. Returns JWT `{ access_token, expires_at }`. Rate-limited (25/15m). |
| `POST` | `/login` | Public | Authenticate user. Returns JWT `{ access_token, expires_at }`. Rate-limited (25/15m). |

### 🗺️ Catalog & Destinations
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Returns system health, uptime, and database connection state. |
| `GET` | `/catalog` | Public | Returns tourist attractions catalog (cached in-memory, TTL: 60s). |
| `GET` | `/recommend` | Bearer | Internal lightweight TF-IDF recommendation fallback. |

### 🤖 AI Recommendations (Proxy to ML)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/recommend/ml` | Public | Semantic TF-IDF + Cosine similarity recommendations with explanations. |
| `POST` | `/recommend/personalized` | Bearer | Personalized recommendation combining user history, liked places & visited states. |
| `POST` | `/predict-budget` | Public | ML Gradient Boosting budget estimation with confidence intervals. |
| `POST` | `/predict-budget-detailed` | Public | Predicts total budget with granular category breakdown (Stay, Food, Transit, Activities). |

### 📅 Itinerary Planning & Route Optimization
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/itinerary/generate` | Optional | Generates multi-day itinerary via OR-Tools TSP with pace & clustering. Saves to DB if logged in. |
| `GET` | `/itinerary/:id` | Public | Retrieves a saved itinerary by unique ID. |
| `PUT` | `/itinerary/:id` | Bearer | Updates itinerary structure, days, locked attractions, or budget (Owner only). |
| `POST` | `/itinerary/:id/recalculate` | Bearer | Recomputes transit distance and timeline when stops are reordered (Owner only). |
| `POST` | `/itinerary/:id/regenerate-day` | Bearer | Regenerates a single day while preserving locked (🔒) stops (Owner only). |
| `DELETE` | `/itinerary/:id` | Bearer | Deletes a saved itinerary (Owner only). |
| `GET` | `/itineraries/user/me` | Bearer | Lists all itineraries belonging to the authenticated user. |

### 🧳 Trip Management (CRUD)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/trips` | Bearer | Lists all trips created by the authenticated user. |
| `POST` | `/trips` | Bearer | Creates and persists a new trip record. |
| `PUT` | `/trips/:id` | Bearer | Updates trip details or status (`planned`, `booked`, `completed`, `cancelled`). |
| `DELETE` | `/trips/:id` | Bearer | Deletes a trip record (Owner only). |

### 💬 Conversational AI Travel Assistant
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/chat/message` | Optional | Send user message. Returns assistant reply, structured cards (destinations, budget, itinerary), slots, and suggestions. |
| `GET` | `/chat/history/:sessionId` | Public | Retrieves past conversation messages and preserved memory slots. |
| `DELETE` | `/chat/history/:sessionId` | Public | Clears conversation history and wipes session memory slots. |

### 📊 Telemetry & User Interactions
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/interactions` | Bearer | Records user activity (`destination_view`, `destination_save`, `recommendation_click`, `recommendation_feedback`, `trip_create`). |
| `GET` | `/interactions/me` | Bearer | Retrieves user interaction telemetry, save counts, view counts, and recent activity. |

---

## 2. Python FastAPI Microservice Endpoints

All endpoints are hosted at `http://127.0.0.1:8001` (or internal container URL `http://ml-service:8001`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Microservice health, loaded model status, and indexed place counts. |
| `GET` | `/models/status` | Model training metadata, $R^2$ scores, MAE, and feature names. |
| `GET` | `/datasets/statistics` | Dataset distribution, states covered, and cost statistics. |
| `POST` | `/recommend` | Content-based semantic matching with keyword explanations. |
| `POST` | `/recommend-personalized` | Hybrid recommendation incorporating user interaction history. |
| `GET` | `/similar-places/{place_id}` | Finds nearest neighbors to a specific attraction. |
| `POST` | `/predict-budget` | Gradient Boosting trip expense prediction with 80% confidence interval. |
| `POST` | `/predict-budget-detailed` | Granular cost breakdown: Stay, Dining, Transit, Activities, Miscellaneous. |
| `POST` | `/itinerary/generate-intelligent` | Multi-day route optimization using K-Means clustering + Google OR-Tools TSP. |
| `POST` | `/itinerary/recalculate` | Recalculates exact Haversine route distances and durations for reordered stops. |
