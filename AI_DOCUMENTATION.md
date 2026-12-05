# 🤖 GhumoO AI Travel Assistant — Architecture & Technical Documentation

> **System:** GhumoO Conversational AI Travel Assistant  
> **Status:** Production Ready  
> **Engine:** Grounded Multi-Turn NLU & Tool Orchestration Engine  
> **Integration:** Express Backend + Python FastAPI ML Services + React/Tailwind/Framer Motion Frontend

---

## 1. Overview & Identity

The **GhumoO AI Travel Assistant** is an intelligent, multi-turn conversational agent designed specifically for Indian travel planning. Rather than relying on generic LLMs that may hallucinate non-existent attractions, fabricated hotel rates, or unrealistic transit durations, GhumoO's conversational architecture is strictly **grounded** in verified Indian travel datasets, Machine Learning models ($R^2 = 0.9559$ Gradient Boosting for budget prediction), and Google OR-Tools algorithmic routing.

### Key Capabilities:
- **Natural Language Understanding (NLU):** Extracts travel destination, duration, budget, group size, travel pace, transport mode, and specific interests.
- **Multi-Turn Context & Slot Preservation:** Retains conversational context across turns, asking targeted follow-up questions for missing parameters without repetitive prompts.
- **Grounded Tool Execution:** Invokes deterministic tools for destination recommendation, cost forecasting, and itinerary scheduling.
- **Rich Structured UI Cards:** Renders interactive visual cards inside the conversation feed for destinations, budget breakdowns, and multi-day itinerary plans.
- **Direct Editor Handoff:** Seamlessly transfers assistant-generated itineraries directly into the interactive Leaflet map itinerary editor.
- **Action Confirmation Gates:** Irreversible actions (such as saving a trip to a user's profile) require explicit user confirmation.

---

## 2. Architecture & Data Flow

```
┌────────────────────────────────────────────────────────┐
│                   React Frontend                       │
│  - Floating Assistant Widget (AiAssistantWidget.tsx)    │
│  - Full-Screen Assistant Page (AiAssistantPage.tsx)    │
│  - Interactive Cards (ChatStructuredCard.tsx)          │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP POST /chat/message
                           ▼
┌────────────────────────────────────────────────────────┐
│                   Express Backend                      │
│                 (server/src/routes/chat.ts)            │
│  - Session Management (MongoDB / Memory Fallback)      │
│  - JWT Authorization & User Binding                    │
│  - Rate Limiting & Input Sanitization                  │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│             Conversational Orchestrator                │
│             (server/src/services/aiAssistant.ts)       │
│  - Slot Extractor (Regex + Semantic Entity Parser)     │
│  - Intent Classifier & Confirmation State Machine      │
└────────────┬─────────────┬─────────────┬───────────────┘
             │             │             │
             ▼             ▼             ▼
┌─────────────────┐ ┌───────────────┐ ┌──────────────────┐
│ Destination DB  │ │  ML Service   │ │   OR-Tools TSP   │
│ 103 Attractions │ │GradientBoost  │ │ Route Optimizer  │
│  in 24 States   │ │Budget Predict │ │ Day-wise Clusters│
└─────────────────┘ └───────────────┘ └──────────────────┘
```

---

## 3. Slot Extraction & Multi-Turn State Machine

The conversational assistant tracks conversation state through structured slots:

```typescript
export interface ConversationSlots {
  destination?: string;
  duration_days?: number;
  budget?: number;
  travelers?: number;
  pace?: "relaxed" | "balanced" | "packed";
  transport_mode?: "car" | "flight" | "train" | "bus";
  interests?: string[];
  pendingConfirmation?: "save_trip" | null;
}
```

### Entity Extraction Rules:
1. **Destinations:** Evaluated against 50+ recognized Indian tourist cities and states (e.g., Goa, Kerala, Manali, Jaipur, Varanasi, Leh-Ladakh, Coorg).
2. **Duration:** Matches explicit day mentions (`"4 days"`, `"1 week"`, `"weekend"`).
3. **Budget:** Handles currency symbols, shorthand `k` notation (`"20k"` $\rightarrow$ 20,000), and numeric budget values.
4. **Travelers:** Matches explicit counts (`"2 people"`, `"3 friends"`) and keywords (`"solo"`, `"couple"`, `"family"`).
5. **Pace & Transport:** Automatically identifies transport preferences (`"flight"`, `"train"`, `"car"`) and pace (`"relaxed"`, `"balanced"`, `"packed"`).

---

## 4. Grounded Tool Inventory

All assistant outputs are backed by validated backend endpoints and ML pipelines:

| Tool Name | Trigger Example | Backend Service / Endpoint | Return Type |
|---|---|---|---|
| `recommendDestinationsTool` | *"Suggest peaceful hill stations"* | FastAPI `/recommend` or MongoDB Catalog | `structuredType: "destinations"` |
| `predictBudgetTool` | *"What is the budget for 4 days in Kerala?"* | FastAPI `/predict-budget-detailed` ($R^2 = 0.9559$) | `structuredType: "budget"` |
| `generateItineraryTool` | *"Plan a 3-day trip to Goa under ₹15,000"* | FastAPI `/itinerary/generate-intelligent` (Google OR-Tools) | `structuredType: "itinerary"` |
| `confirmSaveTrip` | *"Yes, save this trip"* | `POST /trips` (User Profile) | `structuredType: "confirmation"` |

---

## 5. Rich Frontend Component System

1. **`ChatStructuredCard.tsx`**:
   - **Destinations Card:** Displays matching destinations with high-resolution imagery, state tags, match scores, and a `"Plan Trip"` action button.
   - **Budget Breakdown Card:** Displays total estimated expense along with a 4-category cost distribution (Accommodation, Dining, Transit, Activities) and confidence intervals.
   - **Itinerary Preview Card:** Renders daily route highlights with day badges, stop counts, and an `"Open in Editor"` button that loads the full plan into the Leaflet interactive map editor.
   - **Confirmation Badge:** Displays success states for confirmed actions.

2. **`AiAssistantWidget.tsx`**:
   - Floating action button present on all pages (with subtle pulse animation).
   - Glassmorphic slide-up drawer with auto-scrolling message history.
   - Pre-loaded suggested prompt chips and real-time typing indicators.

3. **`AiAssistantPage.tsx`**:
   - Full-screen dedicated assistant interface (`/assistant` and `/chat`).
   - Left sidebar displaying active memory slots in real time, suggested questions, and quick trip-planning actions.

---

## 6. Verification & Automated Test Suite

A dedicated integration test script (`server/scripts/test_chat_complete.ts`) validates the entire conversational subsystem:

```bash
cd server && npx tsx scripts/test_chat_complete.ts
```

### Verified Test Cases:
- ✅ **Test 1 (Input Validation):** Rejects empty messages with HTTP 400.
- ✅ **Test 2 (Greeting Intent):** Returns friendly greeting and suggested query chips.
- ✅ **Test 3 (Recommendation Query):** Accurately returns structured destination cards for thematic queries.
- ✅ **Test 4 (Budget Prediction):** Predicts total expenses and provides category breakdown for specified destinations and group sizes.
- ✅ **Test 5 (Multi-Turn Slot Preservation & Routing):** Progressively collects destination $\rightarrow$ duration $\rightarrow$ budget across turns and executes Google OR-Tools itinerary generation.
- ✅ **Test 6 (History Retrieval):** Retrieves persistent session messages from `GET /chat/history/:sessionId`.
- ✅ **Test 7 (History Clearing):** Successfully wipes session state via `DELETE /chat/history/:sessionId`.
