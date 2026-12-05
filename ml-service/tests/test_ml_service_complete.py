import sys
import os
import unittest

# Ensure ml-service root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from main import app

class TestMlServiceComplete(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_context = TestClient(app)
        cls.client = cls.client_context.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client_context.__exit__(None, None, None)

    # ── 1. Model Loading & System Health ────────────────────────────────────
    def test_01_health_check(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ok")
        self.assertTrue(data["recommender_loaded"])
        self.assertTrue(data["budget_model_loaded"])
        self.assertGreater(data["indexed_places"], 50)
        print("✓ Health Check Passed: Models fully loaded and active")

    def test_02_models_status(self):
        res = self.client.get("/models/status")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["recommender"]["status"], "ready")
        self.assertEqual(data["budget_model"]["status"], "ready")
        self.assertIn("mae", data["budget_model"])
        self.assertIn("r2_score", data["budget_model"])
        print(f"✓ Model Status Passed: Budget R²={data['budget_model']['r2_score']}, Recommender Places={data['recommender']['places_indexed']}")

    def test_03_dataset_statistics(self):
        res = self.client.get("/datasets/statistics")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("total_destinations", data)
        self.assertIn("states_covered_count", data)
        print(f"✓ Dataset Statistics Passed: {data['total_destinations']} destinations across {data['states_covered_count']} states")

    # ── 2. Recommendation Engine ───────────────────────────────────────────
    def test_04_recommend_valid(self):
        payload = {
            "mood": "ancient forts and royal heritage palaces",
            "budget": 35000,
            "tags": ["culture", "history"],
            "top_k": 5
        }
        res = self.client.post("/recommend", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("recommendations", data)
        self.assertGreaterEqual(len(data["recommendations"]), 1)
        first_rec = data["recommendations"][0]
        self.assertIn("name", first_rec)
        self.assertIn("combined_score", first_rec)
        self.assertIn("why_recommended", first_rec)
        print(f"✓ Semantic Recommendation: Top match='{first_rec['name']}' (score: {first_rec['combined_score']:.3f})")

    def test_05_recommend_personalized(self):
        payload = {
            "mood": "peaceful nature lakes",
            "budget": 20000,
            "user_history_tags": ["nature", "lake", "serene"],
            "liked_place_ids": [1, 2],
            "visited_destinations": ["Goa"],
            "top_k": 5
        }
        res = self.client.post("/recommend-personalized", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data.get("is_personalized", False))
        self.assertGreaterEqual(len(data["recommendations"]), 1)
        print(f"✓ Personalized Recommendation: Generated {len(data['recommendations'])} personalized suggestions")

    def test_06_similar_places(self):
        res = self.client.get("/similar-places/1?top_k=3")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("similar_places", data)
        self.assertGreater(len(data["similar_places"]), 0)
        print(f"✓ Similar Places Passed: Found {len(data['similar_places'])} similar places to place #1")

    # ── 3. Budget Prediction Model ──────────────────────────────────────────
    def test_07_budget_prediction_standard(self):
        payload = {
            "region": "Rajasthan",
            "duration_days": 5,
            "travelers": 2,
            "month": 11,
            "hotel_style": "standard",
            "transport_mode": "car",
            "food_preference": "mixed",
            "group_type": "couple",
            "num_destinations": 2
        }
        res = self.client.post("/predict-budget", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertGreater(data["predicted_cost"], 0)
        self.assertLess(data["confidence_low"], data["predicted_cost"])
        self.assertGreater(data["confidence_high"], data["predicted_cost"])
        print(f"✓ Budget Prediction Passed: Predicted ₹{data['predicted_cost']:,} (Range: ₹{data['confidence_low']:,} - ₹{data['confidence_high']:,})")

    def test_08_budget_prediction_detailed(self):
        payload = {
            "region": "Goa",
            "duration_days": 4,
            "travelers": 2,
            "month": "Dec",
            "hotel_style": "standard",
            "transport_mode": "flight"
        }
        res = self.client.post("/predict-budget-detailed", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("breakdown", data)
        breakdown = data["breakdown"]
        self.assertGreater(breakdown["accommodation"], 0)
        self.assertGreater(breakdown["food"], 0)
        self.assertGreater(breakdown["transportation"], 0)
        print(f"✓ Detailed Budget Breakdown: Total=₹{data['predicted_cost']:,} (Stay: ₹{breakdown['accommodation']:,}, Food: ₹{breakdown['food']:,})")

    # ── 4. Intelligent Itinerary & Route Optimization ───────────────────────
    def test_09_itinerary_generate_intelligent(self):
        payload = {
            "starting_location": "Delhi",
            "destination": "Rajasthan",
            "duration_days": 3,
            "travelers": 2,
            "total_budget": 35000,
            "travel_interests": ["Heritage", "Culture"],
            "pace": "balanced",
            "transport_mode": "car"
        }
        res = self.client.post("/itinerary/generate-intelligent", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["duration_days"], 3)
        self.assertGreater(data["total_places_visited"], 0)
        self.assertGreater(data["total_travel_distance_km"], 0)
        self.assertIn("Google OR-Tools", data["optimization_algorithm"])
        print(f"✓ Intelligent Itinerary Generation: {data['total_places_visited']} attractions across {len(data['days'])} days, distance={data['total_travel_distance_km']} km")

    def test_10_itinerary_recalculate(self):
        # Create a sample 2-stop day for recalculation
        days = [{
            "day_number": 1,
            "title": "Day 1",
            "attractions": [
                {
                    "name": "Amber Fort",
                    "lat": 26.9855,
                    "lng": 75.8513,
                    "visit_duration_hours": 2.5,
                    "is_locked": True
                },
                {
                    "name": "Hawa Mahal",
                    "lat": 26.9239,
                    "lng": 75.8267,
                    "visit_duration_hours": 1.5,
                    "is_locked": False
                }
            ],
            "total_travel_km": 0.0,
            "total_active_hours": 0.0
        }]
        res = self.client.post("/itinerary/recalculate", json={"days": days, "transport_mode": "car"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertGreater(data["total_travel_distance_km"], 0)
        print(f"✓ Route Recalculation: Distance between Amber Fort and Hawa Mahal = {data['total_travel_distance_km']} km")

    # ── 5. Edge Cases & Boundary Handling ───────────────────────────────────
    def test_11_invalid_recommend_inputs(self):
        # Missing or negative budget
        res = self.client.post("/recommend", json={"mood": "beach", "budget": -500})
        self.assertEqual(res.status_code, 422)

        # Empty mood string
        res = self.client.post("/recommend", json={"mood": "   ", "budget": 10000})
        self.assertEqual(res.status_code, 422)
        print("✓ Edge Case: Invalid recommendation parameters properly rejected with HTTP 422")

    def test_12_invalid_budget_inputs(self):
        # Out-of-bounds month (e.g. 15)
        res = self.client.post("/predict-budget", json={
            "region": "Goa",
            "duration_days": 3,
            "travelers": 2,
            "month": 15
        })
        self.assertEqual(res.status_code, 422)

        # Negative travelers
        res = self.client.post("/predict-budget", json={
            "region": "Goa",
            "duration_days": 3,
            "travelers": -1,
            "month": 5
        })
        self.assertEqual(res.status_code, 422)
        print("✓ Edge Case: Out-of-bounds budget parameters rejected with HTTP 422")

if __name__ == "__main__":
    unittest.main()
