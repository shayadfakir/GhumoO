"""
GhumoO — Enhanced Synthetic Trip Cost Dataset Generator v2
===========================================================
Generates a richer synthetic dataset for budget prediction training.

Improvements over v1:
  - More regions (19 vs 13)
  - New features: transport_mode, food_preference, group_type, num_destinations
  - More realistic cost breakdown
  - Documented estimation methodology
  - 5000 rows by default

NOTE: This is SYNTHETIC data — not real trip expenses.
All costs are simulated using documented formulas, not actual prices.

Run:
    python data_pipeline/generate_trips_v2.py
    python data_pipeline/generate_trips_v2.py --rows 5000 --output data/trips_v2.csv
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent

# ── All features ──────────────────────────────────────────────────────────────

REGIONS = [
    "Rajasthan", "Goa", "Kerala", "Uttarakhand", "Himachal Pradesh",
    "Karnataka", "Maharashtra", "Uttar Pradesh", "Ladakh", "Tamil Nadu",
    "West Bengal", "Punjab", "Andaman", "Sikkim", "Odisha",
    "Gujarat", "Madhya Pradesh", "Telangana", "Assam",
]

HOTEL_STYLES = ["budget", "standard", "premium", "luxury"]
TRANSPORT_MODES = ["bus", "train", "flight", "self_drive"]
FOOD_PREFERENCES = ["veg", "non_veg", "mixed"]
GROUP_TYPES = ["solo", "couple", "family", "friends"]

# ── Cost estimation parameters ────────────────────────────────────────────────
# Source: Typical India budget travel rates (2023–2024)
# Ref: MakeMyTrip holiday packages, Backpacker India guides

REGION_BASE_DAILY_COST: dict[str, float] = {
    "Rajasthan": 3200,       "Goa": 3800,
    "Kerala": 3500,          "Uttarakhand": 3000,
    "Himachal Pradesh": 3400,"Karnataka": 3100,
    "Maharashtra": 2800,     "Uttar Pradesh": 2600,
    "Ladakh": 4500,          "Tamil Nadu": 2900,
    "West Bengal": 2700,     "Punjab": 2500,
    "Andaman": 4200,         "Sikkim": 3300,
    "Odisha": 2500,          "Gujarat": 2800,
    "Madhya Pradesh": 2600,  "Telangana": 2900,
    "Assam": 2700,
}

HOTEL_MULTIPLIER: dict[str, float] = {
    "budget": 0.70, "standard": 1.00, "premium": 1.50, "luxury": 2.20,
}

MONTH_MULTIPLIER: dict[int, float] = {
    1: 1.08, 2: 1.02, 3: 1.10, 4: 1.12, 5: 0.92,
    6: 0.82, 7: 0.85, 8: 0.88, 9: 0.95, 10: 1.15,
    11: 1.12, 12: 1.20,
}

# Base transport cost: ticket cost (one-way, single person, rough estimate)
TRANSPORT_BASE_COST: dict[str, float] = {
    "bus": 800,         # Average sleeper bus
    "train": 1200,      # Average AC train
    "flight": 4500,     # Average domestic flight
    "self_drive": 2500, # Fuel + tolls per person
}

# Remote regions need extra transport
REMOTE_REGIONS = {"Ladakh", "Andaman", "Sikkim"}

FOOD_MULTIPLIER: dict[str, float] = {
    "veg": 0.85, "non_veg": 1.00, "mixed": 0.95,
}

GROUP_DISCOUNT: dict[str, float] = {
    "solo": 1.00,     # Solo pays full
    "couple": 0.95,   # Small shared savings
    "family": 0.88,   # Family packages cheaper per person
    "friends": 0.90,  # Shared accommodation discounts
}


def compute_trip_cost(
    rng: np.random.Generator,
    region: str,
    duration_days: int,
    travelers: int,
    month: int,
    hotel_style: str,
    transport_mode: str,
    food_preference: str,
    group_type: str,
    num_destinations: int,
) -> dict[str, float]:
    """
    Compute estimated total trip cost with realistic breakdown.
    Returns a dict with component costs and total.
    """
    base_daily = REGION_BASE_DAILY_COST.get(region, 3000)
    hotel_mult = HOTEL_MULTIPLIER.get(hotel_style, 1.0)
    season_mult = MONTH_MULTIPLIER.get(month, 1.0)
    food_mult = FOOD_MULTIPLIER.get(food_preference, 1.0)
    group_disc = GROUP_DISCOUNT.get(group_type, 1.0)

    # Accommodation: 35% of daily base × hotel style × season
    daily_accommodation = base_daily * 0.35 * hotel_mult * season_mult
    accommodation_total = daily_accommodation * duration_days * travelers

    # Food: 25% of daily base × food preference
    daily_food = base_daily * 0.25 * food_mult * season_mult
    food_total = daily_food * duration_days * travelers

    # Transport: based on mode + remote surcharge
    transport_base = TRANSPORT_BASE_COST.get(transport_mode, 1200)
    if region in REMOTE_REGIONS:
        transport_base *= rng.uniform(1.5, 2.2)
    transport_total = transport_base * travelers * rng.uniform(0.9, 1.3)

    # Activities & entry fees: scales with num_destinations
    activity_per_dest = rng.uniform(500, 2500)
    activities_total = activity_per_dest * num_destinations * travelers * 0.6

    # Miscellaneous: tips, local transport, shopping
    misc_total = base_daily * 0.08 * duration_days * travelers

    # Subtotal before discounts
    subtotal = accommodation_total + food_total + transport_total + activities_total + misc_total

    # Group discount
    subtotal *= group_disc

    # Noise: ±12% realistic variation
    noise = rng.normal(1.0, 0.07)
    total = max(2500.0, subtotal * noise)

    return {
        "accommodation": round(accommodation_total * group_disc * noise, 2),
        "food": round(food_total * group_disc * noise, 2),
        "transport": round(transport_total * group_disc * noise, 2),
        "activities": round(activities_total * group_disc * noise, 2),
        "miscellaneous": round(misc_total * group_disc * noise, 2),
        "actual_cost": round(total, 2),
    }


def _avg_place_cost_for_region(rng: np.random.Generator, region: str) -> float:
    base = REGION_BASE_DAILY_COST.get(region, 3000)
    return float(rng.uniform(base * 0.6, base * 1.5))


def generate_trips(n_rows: int = 5000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows: list[dict] = []

    for i in range(n_rows):
        region = str(rng.choice(REGIONS))
        duration_days = int(rng.integers(2, 15))
        travelers = int(rng.integers(1, 8))
        month = int(rng.integers(1, 13))
        hotel_style = str(rng.choice(HOTEL_STYLES))
        transport_mode = str(rng.choice(TRANSPORT_MODES))
        food_preference = str(rng.choice(FOOD_PREFERENCES))
        group_type = str(rng.choice(GROUP_TYPES))
        num_destinations = int(rng.integers(1, 5))
        avg_place_cost = _avg_place_cost_for_region(rng, region)

        costs = compute_trip_cost(
            rng=rng,
            region=region,
            duration_days=duration_days,
            travelers=travelers,
            month=month,
            hotel_style=hotel_style,
            transport_mode=transport_mode,
            food_preference=food_preference,
            group_type=group_type,
            num_destinations=num_destinations,
        )

        rows.append({
            "trip_id": i + 1,
            "region": region,
            "duration_days": duration_days,
            "travelers": travelers,
            "month": month,
            "hotel_style": hotel_style,
            "transport_mode": transport_mode,
            "food_preference": food_preference,
            "group_type": group_type,
            "num_destinations": num_destinations,
            "avg_place_cost": round(avg_place_cost, 2),
            **costs,
        })

    return pd.DataFrame(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate enhanced synthetic trip data v2")
    parser.add_argument("--rows", type=int, default=5000)
    parser.add_argument("--output", type=str, default="data/trips_v2.csv")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    out_path = ROOT / args.output
    out_path.parent.mkdir(parents=True, exist_ok=True)

    print(f"Generating {args.rows} synthetic trip records...")
    df = generate_trips(args.rows, seed=args.seed)
    df.to_csv(out_path, index=False)

    print(f"\nSaved {len(df)} records → {out_path}")
    print("\nNumeric summary:")
    print(df[["duration_days", "travelers", "avg_place_cost", "actual_cost"]].describe().round(0))

    print("\nCost breakdown averages (INR):")
    for col in ["accommodation", "food", "transport", "activities", "miscellaneous", "actual_cost"]:
        print(f"  {col:<18} mean: ₹{df[col].mean():,.0f}   median: ₹{df[col].median():,.0f}")

    print("\nRegion distribution (sample):")
    print(df["region"].value_counts().head(8))

    print(f"\n⚠  NOTE: All values are SYNTHETIC — not real trip expenses.")


if __name__ == "__main__":
    main()
