"""
Generate a realistic synthetic trip-cost dataset for training the budget model.

Usage:
    python generate_synthetic_trips.py
    python generate_synthetic_trips.py --rows 5000 --output data/trips.csv
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

REGIONS = [
    "Rajasthan",
    "Goa",
    "Kerala",
    "Uttarakhand",
    "Himachal Pradesh",
    "Karnataka",
    "Maharashtra",
    "Uttar Pradesh",
    "Ladakh",
    "Tamil Nadu",
    "West Bengal",
    "Punjab",
    "Andaman",
]

HOTEL_STYLES = ["budget", "standard", "premium", "luxury"]

# Base daily cost multipliers by region (INR per person per day, approximate)
REGION_BASE_COST: dict[str, float] = {
    "Rajasthan": 3200,
    "Goa": 3800,
    "Kerala": 3500,
    "Uttarakhand": 3000,
    "Himachal Pradesh": 3400,
    "Karnataka": 3100,
    "Maharashtra": 2800,
    "Uttar Pradesh": 2600,
    "Ladakh": 4500,
    "Tamil Nadu": 2900,
    "West Bengal": 2700,
    "Punjab": 2500,
    "Andaman": 4200,
}

HOTEL_MULTIPLIER: dict[str, float] = {
    "budget": 0.75,
    "standard": 1.0,
    "premium": 1.45,
    "luxury": 2.1,
}

# Seasonal demand — peak travel months cost more
MONTH_MULTIPLIER: dict[int, float] = {
    1: 1.05,
    2: 1.0,
    3: 1.08,
    4: 1.12,
    5: 0.95,
    6: 0.85,
    7: 0.88,
    8: 0.9,
    9: 0.95,
    10: 1.15,
    11: 1.1,
    12: 1.2,
}


def _avg_place_cost_for_region(rng: np.random.Generator, region: str) -> float:
    base = REGION_BASE_COST.get(region, 3000)
    return float(rng.uniform(base * 0.7, base * 1.4))


def _compute_actual_cost(
    region: str,
    duration_days: int,
    travelers: int,
    month: int,
    hotel_style: str,
    avg_place_cost: float,
    rng: np.random.Generator,
) -> float:
    """Simulate total trip cost with group discounts and noise."""
    daily = REGION_BASE_COST.get(region, 3000)
    hotel = HOTEL_MULTIPLIER.get(hotel_style, 1.0)
    season = MONTH_MULTIPLIER.get(month, 1.0)

    # Blend region baseline with place-specific cost signal
    blended_daily = 0.55 * daily + 0.45 * avg_place_cost

    per_person = blended_daily * hotel * season * duration_days

    # Mild group discount for larger parties
    group_factor = 1.0 - min(0.12, (travelers - 1) * 0.025)
    total = per_person * travelers * group_factor

    # Transport surcharge for remote regions
    if region in {"Ladakh", "Andaman", "Himachal Pradesh"}:
        total *= rng.uniform(1.08, 1.18)

    noise = rng.normal(1.0, 0.08)
    return max(3000.0, total * noise)


def generate_trips(n_rows: int, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows: list[dict] = []

    for i in range(n_rows):
        region = str(rng.choice(REGIONS))
        duration_days = int(rng.integers(1, 15))
        travelers = int(rng.integers(1, 7))
        month = int(rng.integers(1, 13))
        hotel_style = str(rng.choice(HOTEL_STYLES))
        avg_place_cost = _avg_place_cost_for_region(rng, region)
        actual_cost = _compute_actual_cost(
            region, duration_days, travelers, month, hotel_style, avg_place_cost, rng
        )

        rows.append(
            {
                "trip_id": i + 1,
                "region": region,
                "duration_days": duration_days,
                "travelers": travelers,
                "month": month,
                "hotel_style": hotel_style,
                "avg_place_cost": round(avg_place_cost, 2),
                "actual_cost": round(actual_cost, 2),
            }
        )

    return pd.DataFrame(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate synthetic trip cost data")
    parser.add_argument("--rows", type=int, default=3000, help="Number of trip records")
    parser.add_argument(
        "--output",
        type=str,
        default="data/trips.csv",
        help="Output CSV path (relative to ml-service/)",
    )
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    out_path = root / args.output
    out_path.parent.mkdir(parents=True, exist_ok=True)

    df = generate_trips(args.rows, seed=args.seed)
    df.to_csv(out_path, index=False)

    print(f"Wrote {len(df)} synthetic trip records to {out_path}")
    print(df.describe()[["duration_days", "travelers", "month", "avg_place_cost", "actual_cost"]].round(2))


if __name__ == "__main__":
    main()
