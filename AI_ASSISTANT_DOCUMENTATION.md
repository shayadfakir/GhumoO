# 🤖 GhumoO — Advanced AI Travel Assistant Documentation

> **System:** GhumoO AI Travel Assistant  
> **Architecture:** Grounded NLU + Multi-Turn Slot Filling + Controlled Tool Orchestration  
> **Security Model:** Zero-Hallucination Grounded Tools & Client-Side Credential Isolation  

---

## 1. Overview & Vision

The **GhumoO AI Travel Assistant** is designed as an intelligent, conversational travel co-pilot for Indian tourism. Rather than an ungrounded chatbot that invents imaginary hotels or unrealistic travel times, GhumoO connects multi-turn natural language understanding directly to verified backend tools, Machine Learning prediction models ($R^2 = 0.9559$), and Google OR-Tools routing algorithms.

---

## 2. Conversational Capabilities & NLU Intent Matching

The assistant extracts constraints, traveler preferences, and entity parameters across multiple conversational turns:

| User Intent | Example Query | Tool Executed | UI Card Rendered |
|---|---|---|---|
| **Trip Planning & Itinerary** | *"Plan a 4-day trip to Goa under ₹20,000"* | `generateItineraryTool` (OR-Tools) | `ChatStructuredCard` (Itinerary preview with "Open in Editor") |
| **Trip Expense Forecast** | *"What is the budget for 4 days in Kerala for 2 people?"* | `predictBudgetTool` (Gradient Boosting) | `ChatStructuredCard` (Stay, Dining, Transit breakdown) |
| **Thematic Recommendations** | *"Suggest peaceful hill stations in North India"* | `recommendDestinationsTool` | `ChatStructuredCard` (Photo carousel with match score) |
| **Destination Comparison** | *"Compare Goa and Gokarna"* | `compareDestinationsTool` | Formatted comparison analysis (Vibe, budget, best season) |
| **Similar Destinations** | *"Find destinations similar to Manali"* | `getSimilarDestinationsTool` | `ChatStructuredCard` (Nearest neighbors by terrain & tags) |
| **Save Trip (Confirmation Gate)** | *"Yes, save this trip to my profile"* | `confirmSaveTrip` | `ChatStructuredCard` (Success confirmation alert) |

---

## 3. Multi-Turn Conversational Memory & Slot Extraction

The engine extracts and persists parameters in real time across conversational turns:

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

### Cumulative Slot Filling Flow:
1. **Turn 1 (Destination):** User: *"I want to visit Goa."* $\rightarrow$ Slot `destination = "Goa"`. Assistant asks: *"How many days are you planning your trip for?"*
2. **Turn 2 (Duration):** User: *"For 3 days."* $\rightarrow$ Slot `duration_days = 3`. Assistant asks: *"What is your approximate total budget (in ₹ INR)?"*
3. **Turn 3 (Budget & Travelers):** User: *"Budget is ₹15,000 for 2 people."* $\rightarrow$ Slots `budget = 15000, travelers = 2`.
4. **Turn 4 (Execution):** The assistant combines all accumulated parameters and invokes Google OR-Tools to return a route-optimized daily itinerary with interactive Leaflet map links!

---

## 4. Grounded Tool Inventory

All assistant actions execute through authenticated, validated backend services:

1. **`recommendDestinationsTool(query, budget, top_k)`**:
   - Computes TF-IDF cosine similarity across 103 Indian attractions and blends budget-fit and popularity scores.
2. **`predictBudgetTool(region, duration_days, travelers, transport_mode, hotel_style)`**:
   - Calls FastAPI `/predict-budget-detailed` powered by `GradientBoostingRegressor` ($R^2 = 0.9559$).
   - Returns 5-category breakdown: Accommodation, Food, Transportation, Activities, Miscellaneous.
3. **`generateItineraryTool(destination, duration_days, travelers, total_budget, pace, transport_mode)`**:
   - Clusters daily stops using K-Means and computes TSP tours via Google OR-Tools.
4. **`getSimilarDestinationsTool(destName)`**:
   - Queries nearest neighbor feature vectors to return similar alternatives based on terrain, altitude, and activities.

---

## 5. UI Integration & User Experience

- **Global Floating Widget (`AiAssistantWidget.tsx`):**
  - Ambient glowing indicator on all pages.
  - Slide-up glassmorphic drawer with real-time typing indicators, auto-scroll, and suggested prompt chips.
- **Dedicated Full-Screen Assistant (`AiAssistantPage.tsx`):**
  - Route: `/assistant` and `/chat`.
  - Memory inspector sidebar displaying active slots (Destination, Duration, Budget, Travelers, Pace).
- **Interactive Chat Cards (`ChatStructuredCard.tsx`):**
  - Renders inline visual cards for destinations, budget forecasts, and day-by-day itineraries with a direct **"Open in Editor"** button navigating to `/trip-results`.
