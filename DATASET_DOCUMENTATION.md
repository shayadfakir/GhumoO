# 📊 GhumoO — Travel Intelligence Dataset Documentation

> **Version:** 2.2.0  
> **Geographic Scope:** India (24 States & Union Territories)  
> **Total Indexed Attractions:** 103 Landmark Destinations  
> **Expense Profiles:** 5,000 Multi-Factor Travel Profiles  
> **License:** Open Database License (ODbL) & Public Domain / Creative Commons (CC-BY 4.0)  

---

## 1. Destination & Attraction Catalog (`places.csv`)

### Data Collection & Provenance
Attraction records were assembled using verified public tourism databases, OpenStreetMap landmark coordinates, and national geographic records:
- **Primary Geocoding:** OpenStreetMap Great-Circle latitude and longitude points.
- **Tourism Metadata:** Curated and cross-referenced with Indian Ministry of Tourism open registries and state tourism promotion boards (e.g., Rajasthan Tourism RTDC, Kerala Tourism KTDC, Himachal Tourism HPTDC).
- **Coordinate Validation:** Every attraction passed rigorous bounding-box geofencing to ensure valid placement inside the Republic of India:
  $$\text{Latitude} \in [8.0^\circ\text{N}, 35.5^\circ\text{N}], \quad \text{Longitude} \in [68.0^\circ\text{E}, 97.5^\circ\text{E}]$$

### Schema Definition

| Field Name | Type | Description | Example |
|---|---|---|---|
| `id` | Integer | Unique identifier for the tourist landmark | `1` |
| `name` | String | Official tourist landmark name | `Jaipur Pink City` |
| `description` | String | Contextual travel summary highlighting key monuments | *"The Pink City of India with magnificent forts..."* |
| `tags` | String | Pipe-delimited semantic travel themes & activity tags | `heritage\|fort\|palace\|architecture` |
| `region` | String | State or Union Territory | `Rajasthan` |
| `avg_cost` | Float | Estimated baseline expense per person (2–3 nights) in INR | `9000` |
| `popularity` | Integer | Traveler engagement score (0–100) | `92` |
| `lat` | Float | Precise WGS84 Latitude | `26.9124` |
| `lng` | Float | Precise WGS84 Longitude | `75.7873` |
| `best_months` | String | Recommended weather travel window | `Oct-Mar` |
| `category` | String | Primary classification (`heritage`, `nature`, `hill`, `beach`, `adventure`, `spiritual`, `wildlife`) | `heritage` |
| `entry_fee_inr` | Integer | Average landmark entry/permit ticket cost | `250` |
| `visit_hours` | Float | Estimated realistic visit duration in hours | `3.5` |
| `image` | String | High-resolution Unsplash photo URL with aspect ratio | `https://images.unsplash.com/...` |

---

## 2. Travel Expense Dataset (`trips_v2.csv`)

### Provenance & Grounding
To train the trip expense predictor without exposing personal traveler data or privacy leaks, GhumoO uses a synthetic dataset of **5,000 realistic multi-day travel combinations**. The synthetic data generation model is anchored in observed market tariff benchmarks (2024–2026):
1. **Accommodation Tiers:**
   - Budget (Hostels, Dhabas, Guesthouses): ₹800 – ₹1,500 / night
   - Standard (3-Star Hotels, Boutique Homestays): ₹2,200 – ₹4,500 / night
   - Premium (4-Star Resorts, Heritage Haveli): ₹5,500 – ₹9,500 / night
   - Luxury (5-Star Heritage Palaces, Private Villas): ₹12,000 – ₹25,000+ / night
2. **Transportation Modalities:**
   - Bus / Public Transit: ₹0.8 – ₹1.5 per km
   - Train (Sleeper / 3AC / 2AC): ₹1.2 – ₹3.2 per km
   - Car / Private Cab: ₹12 – ₹18 per km
   - Flight: Baseline ₹3,500 – ₹8,500 per sector + airport transit
3. **Dining & Food Tariffs:**
   - Vegetarian / Local Thali: ₹350 – ₹600 / day
   - Mixed / Multi-Cuisine: ₹700 – ₹1,400 / day
   - Fine Dining / Coastal Seafood: ₹1,500 – ₹3,200 / day

### Features Utilized for Training

| Feature | Type | Range / Categories |
|---|---|---|
| `region` | Categorical | 13 primary tourist clusters (Rajasthan, Goa, Kerala, Uttarakhand, Himachal, Ladakh, etc.) |
| `duration_days` | Integer | 1 to 90 days |
| `travelers` | Integer | 1 to 20 persons |
| `month` | Integer | 1 to 12 (captures monsoon & winter high-season surges) |
| `hotel_style` | Categorical | `budget`, `standard`, `premium`, `luxury` |
| `transport_mode` | Categorical | `bus`, `train`, `car`, `flight` |
| `food_preference` | Categorical | `vegetarian`, `non-veg`, `mixed` |
| `group_type` | Categorical | `solo`, `couple`, `family`, `friends` |
| `num_destinations`| Integer | 1 to 10 stops |
| `actual_cost` | Float (Target) | Total trip cost in INR |

---

## 3. Data Cleaning, Validation & Quality Metrics

1. **Deduplication:** Place names and geographic centroids are checked for collision within a 2.5 km radius.
2. **Missing-Value Strategy:**
   - Numeric fields (`avg_cost`, `lat`, `lng`) have zero missing entries.
   - Text fields (`description`, `tags`) are lowercased and stripped of whitespace anomalies.
3. **Reproducible Pipeline:**
   - Executable script: `python ml-service/data_pipeline/places_dataset.py`
   - Trip generator: `python ml-service/data_pipeline/generate_trips_v2.py`
   - Recommender trainer: `python ml-service/data_pipeline/train_recommender_v2.py`
   - Budget model trainer: `python ml-service/data_pipeline/train_budget_v2.py`
