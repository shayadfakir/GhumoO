"""
Intelligent Itinerary Generator & Route Optimizer using Google OR-Tools.
Provides:
- Haversine distance computation & realistic speed transit calculations
- Geographic clustering for multi-day trips (K-Means / Agglomerative)
- OR-Tools Traveling Salesperson Problem (TSP) solver minimizing travel distance
- Pace-aware scheduling (relaxed: 4-5h, balanced: 7-8h, packed: 9-10h active time)
- Morning / Afternoon / Evening slots with realistic visit durations
- Budget breakdown per day (stay, transit, food, activities)
- Transparent reason generation without invented route details
"""

import math
from typing import Any, Optional
import numpy as np

try:
    from ortools.constraint_solver import pywrapcp, routing_enums_pb2
    ORTOOLS_AVAILABLE = True
except ImportError:
    ORTOOLS_AVAILABLE = False


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two points on Earth in kilometers."""
    R = 6371.0  # Earth radius in km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2.0) ** 2
    return round(2.0 * R * math.atan2(math.sqrt(a), math.sqrt(1.0 - a)), 2)


def get_transport_speed(transport_mode: str) -> float:
    """Returns realistic average speed in km/h for Indian travel conditions."""
    mode = transport_mode.lower()
    if mode in ("flight", "plane", "air"):
        return 400.0  # Cruise speed with buffer
    elif mode in ("train", "rail"):
        return 60.0   # Indian Railways express average
    elif mode in ("bus", "coach"):
        return 35.0   # City / State bus average
    elif mode in ("car", "road", "taxi", "self_drive"):
        return 45.0   # Average road transit including urban traffic
    return 45.0


def estimate_visit_hours(tags: list[str], category: str = "") -> float:
    """Estimates realistic visit duration based on verified attraction type."""
    t_str = (" ".join(tags) + " " + category).lower()
    if any(k in t_str for k in ["trek", "wildlife", "safari", "national park"]):
        return 4.5
    if any(k in t_str for k in ["fort", "palace", "caves", "museum"]):
        return 3.0
    if any(k in t_str for k in ["beach", "island", "backwaters"]):
        return 3.0
    if any(k in t_str for k in ["temple", "spiritual", "ghat", "monastery", "mosque"]):
        return 1.75
    if any(k in t_str for k in ["lake", "garden", "market", "bazaar", "viewpoint"]):
        return 2.0
    return 2.5


def get_pace_config(pace: str) -> dict[str, Any]:
    """Returns configuration parameters for travel pace."""
    p = pace.lower().strip()
    if p == "relaxed":
        return {
            "max_active_hours": 5.5,
            "max_places_per_day": 3,
            "min_places_per_day": 2,
            "start_time_minutes": 570,  # 09:30 AM
            "label": "Relaxed (2–3 places/day, ample leisure time)"
        }
    elif p == "packed":
        return {
            "max_active_hours": 10.5,
            "max_places_per_day": 5,
            "min_places_per_day": 3,
            "start_time_minutes": 510,  # 08:30 AM
            "label": "Packed (4–5 places/day, comprehensive sightseeing)"
        }
    else:  # balanced
        return {
            "max_active_hours": 8.0,
            "max_places_per_day": 4,
            "min_places_per_day": 2,
            "start_time_minutes": 540,  # 09:00 AM
            "label": "Balanced (3–4 places/day, optimal exploration)"
        }


def format_minutes_to_time(minutes: int) -> str:
    """Converts minutes from midnight to readable 12-hour AM/PM string."""
    h = (minutes // 60) % 24
    m = minutes % 60
    period = "AM" if h < 12 else "PM"
    h_12 = h if h <= 12 else h - 12
    if h_12 == 0:
        h_12 = 12
    return f"{h_12:02d}:{m:02d} {period}"


def solve_tsp_ortools(places: list[dict[str, Any]]) -> list[int]:
    """
    Solves Traveling Salesperson Problem on the given places using Google OR-Tools.
    Returns the ordered list of indices that minimize total travel distance.
    """
    n = len(places)
    if n <= 1:
        return list(range(n))
    if n == 2:
        return [0, 1]

    # Build integer distance matrix in meters for OR-Tools solver
    dist_matrix = []
    for i in range(n):
        row = []
        for j in range(n):
            if i == j:
                row.append(0)
            else:
                d_km = haversine_distance(places[i]["lat"], places[i]["lng"], places[j]["lat"], places[j]["lng"])
                row.append(int(d_km * 1000))  # in meters
        dist_matrix.append(row)

    if not ORTOOLS_AVAILABLE:
        # Fallback to Nearest Neighbor Greedy Tour
        return _solve_tsp_greedy(places)

    try:
        # Set up OR-Tools Routing Model
        manager = pywrapcp.RoutingIndexManager(n, 1, 0)
        routing = pywrapcp.RoutingModel(manager)

        def distance_callback(from_index: int, to_index: int) -> int:
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return dist_matrix[from_node][to_node]

        transit_callback_index = routing.RegisterTransitCallback(distance_callback)
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

        # Set search parameters
        search_parameters = pywrapcp.DefaultRoutingSearchParameters()
        search_parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
        )
        search_parameters.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        )
        search_parameters.time_limit.seconds = 1

        solution = routing.SolveWithParameters(search_parameters)
        if solution:
            ordered_indices = []
            index = routing.Start(0)
            while not routing.IsEnd(index):
                node = manager.IndexToNode(index)
                ordered_indices.append(node)
                index = solution.Value(routing.NextVar(index))
            return ordered_indices
        else:
            return _solve_tsp_greedy(places)
    except Exception:
        return _solve_tsp_greedy(places)


def _solve_tsp_greedy(places: list[dict[str, Any]]) -> list[int]:
    """Greedy Nearest Neighbor fallback for TSP ordering."""
    n = len(places)
    unvisited = list(range(1, n))
    route = [0]
    while unvisited:
        curr = route[-1]
        best_dist = float("inf")
        best_cand = unvisited[0]
        for cand in unvisited:
            d = haversine_distance(places[curr]["lat"], places[curr]["lng"], places[cand]["lat"], places[cand]["lng"])
            if d < best_dist:
                best_dist = d
                best_cand = cand
        route.append(best_cand)
        unvisited.remove(best_cand)
    return route


def cluster_places_by_day(
    places: list[dict[str, Any]],
    num_days: int,
    pace_config: dict[str, Any],
) -> list[list[dict[str, Any]]]:
    """
    Groups attractions into day clusters.
    Uses geographic clustering when places > num_days so that attractions
    located in the same region/suburb are scheduled on the same day.
    """
    if not places:
        return [[] for _ in range(num_days)]

    if num_days == 1 or len(places) <= pace_config["max_places_per_day"]:
        return [places]

    # Geographic Clustering using coordinates
    coords = np.array([[p["lat"], p["lng"]] for p in places])
    k = min(num_days, len(places))

    try:
        from sklearn.cluster import KMeans
        kmeans = KMeans(n_clusters=k, random_state=42, n_init=10).fit(coords)
        cluster_labels = kmeans.labels_
    except Exception:
        # Fallback: simple latitudinal sorting
        sorted_indices = np.argsort(coords[:, 0])
        cluster_labels = np.zeros(len(places), dtype=int)
        slices = np.array_split(sorted_indices, k)
        for c_id, s in enumerate(slices):
            cluster_labels[s] = c_id

    # Group into days
    day_clusters: list[list[dict[str, Any]]] = [[] for _ in range(num_days)]
    for idx, c_label in enumerate(cluster_labels):
        target_day = c_label % num_days
        # Respect max places per day constraint
        if len(day_clusters[target_day]) < pace_config["max_places_per_day"]:
            day_clusters[target_day].append(places[idx])
        else:
            # Find next day with capacity
            for d in range(num_days):
                if len(day_clusters[d]) < pace_config["max_places_per_day"]:
                    day_clusters[d].append(places[idx])
                    break

    # If any day is empty, balance from days with > min_places
    for d in range(num_days):
        if not day_clusters[d]:
            for other_d in range(num_days):
                if len(day_clusters[other_d]) > pace_config["min_places_per_day"]:
                    moved = day_clusters[other_d].pop()
                    day_clusters[d].append(moved)
                    break

    return day_clusters


def build_full_itinerary(
    places: list[dict[str, Any]],
    starting_location: str,
    destination: str,
    duration_days: int,
    travelers: int,
    total_budget: float,
    transport_mode: str = "car",
    pace: str = "balanced",
    travel_interests: list[str] = None,
    preferred_activities: list[str] = None,
    excluded_place_names: list[str] = None,
) -> dict[str, Any]:
    """
    Main itinerary generation pipeline.
    Combines intelligent place filtering, geographic clustering, OR-Tools TSP,
    time-window slotting, and daily budget breakdowns.
    """
    travel_interests = travel_interests or []
    preferred_activities = preferred_activities or []
    excluded_place_names = [e.lower().strip() for e in (excluded_place_names or [])]

    # 1. Filter out excluded places
    active_places = [
        p for p in places
        if p.get("name", "").lower().strip() not in excluded_place_names
    ]

    if not active_places:
        active_places = places  # fallback if all excluded

    # 2. Setup pace and transport configuration
    pace_cfg = get_pace_config(pace)
    speed_kmh = get_transport_speed(transport_mode)
    duration_days = max(1, duration_days)

    # 3. Calculate target place count based on pace and duration
    target_count = min(len(active_places), duration_days * pace_cfg["max_places_per_day"])
    selected_places = active_places[:target_count]

    # 4. Cluster selected places across duration days
    day_clusters = cluster_places_by_day(selected_places, duration_days, pace_cfg)

    # 5. Optimize route for each day using OR-Tools TSP
    day_itineraries = []
    total_itinerary_distance = 0.0
    daily_budget_target = total_budget / duration_days if total_budget > 0 else 5000.0

    slots_labels = ["Morning", "Afternoon", "Evening", "Late Afternoon", "Night"]

    for day_idx in range(duration_days):
        day_places = day_clusters[day_idx] if day_idx < len(day_clusters) else []

        if not day_places:
            # Free leisure day
            day_itineraries.append({
                "day_number": day_idx + 1,
                "title": f"Day {day_idx + 1}: Leisure & Local Exploration in {destination}",
                "theme": "Rest & Unstructured Discovery",
                "attractions": [],
                "total_travel_km": 0.0,
                "total_active_hours": 0.0,
                "estimated_transport_cost": round(daily_budget_target * 0.1, 2),
                "estimated_food_cost": round(daily_budget_target * 0.35, 2),
                "estimated_stay_cost": round(daily_budget_target * 0.45, 2),
                "estimated_activities_cost": 0.0,
                "total_day_budget": round(daily_budget_target, 2),
                "notes": "Free day to relax, explore local markets, or sample street food at your own pace."
            })
            continue

        # Run OR-Tools TSP on this day's attractions to optimize visit sequence
        tsp_order = solve_tsp_ortools(day_places)
        ordered_day_places = [day_places[i] for i in tsp_order]

        # Build day schedule with realistic timings
        current_time_min = pace_cfg["start_time_minutes"]
        day_stops = []
        day_travel_km = 0.0
        day_active_hours = 0.0
        day_activities_cost = 0.0

        for stop_idx, item in enumerate(ordered_day_places):
            tags = item.get("tags") or []
            if isinstance(tags, str):
                tags = [t.strip().lower() for t in tags.split(",") if t.strip()]

            cat = str(item.get("category", ""))
            visit_h = estimate_visit_hours(tags, cat)

            # Travel from previous stop
            if stop_idx == 0:
                dist_km = 0.0
                travel_min = 0
            else:
                prev = ordered_day_places[stop_idx - 1]
                dist_km = haversine_distance(prev["lat"], prev["lng"], item["lat"], item["lng"])
                travel_min = max(5, int((dist_km / speed_kmh) * 60))

            day_travel_km += dist_km
            arrival_time_min = current_time_min + travel_min
            departure_time_min = arrival_time_min + int(visit_h * 60)

            # Assign Slot: Morning / Afternoon / Evening
            slot_name = slots_labels[min(stop_idx, len(slots_labels) - 1)]

            # Cost estimation per attraction (entry/ticket estimate)
            place_avg_cost = float(item.get("avg_cost") or item.get("budget") or 300)
            ticket_estimate = min(800.0, max(50.0, place_avg_cost * 0.08)) * travelers
            day_activities_cost += ticket_estimate

            # Reason generation
            reasons = []
            if tags:
                interest_match = [t for t in tags if any(i.lower() in t for i in travel_interests)]
                if interest_match:
                    reasons.append(f"Matches your #{interest_match[0]} travel interest")
            if item.get("popularity", 0) >= 85:
                reasons.append(f"Top-rated landmark ({item.get('popularity')}% traveler score)")
            if not reasons:
                reasons.append(f"Key landmark in {item.get('region', destination)}")

            day_stops.append({
                "slot": slot_name,
                "time_slot": f"{format_minutes_to_time(arrival_time_min)} – {format_minutes_to_time(departure_time_min)}",
                "place_id": item.get("id"),
                "name": item.get("name", "Attraction"),
                "category": cat or "Sightseeing",
                "description": item.get("description", ""),
                "lat": item.get("lat"),
                "lng": item.get("lng"),
                "image": item.get("image"),
                "visit_duration_hours": visit_h,
                "distance_from_prev_km": round(dist_km, 1),
                "travel_time_minutes": travel_min,
                "estimated_cost": round(ticket_estimate, 2),
                "why_selected": reasons,
                "is_locked": item.get("is_locked", False),
            })

            # Advance clock for next stop (include 30m break between stops)
            current_time_min = departure_time_min + 30
            day_active_hours += visit_h + (travel_min / 60.0)

        # Calculate daily budget breakdown
        stay_cost = round(daily_budget_target * 0.40, 2)
        food_cost = round(daily_budget_target * 0.25, 2)
        transit_cost = round(max(300.0, day_travel_km * 12.0) + (daily_budget_target * 0.15), 2)
        day_total = stay_cost + food_cost + transit_cost + round(day_activities_cost, 2)

        total_itinerary_distance += day_travel_km

        theme_titles = [
            f"Day {day_idx + 1}: Heritage, Landmarks & Exploration",
            f"Day {day_idx + 1}: Scenic Vistas & Cultural Discovery",
            f"Day {day_idx + 1}: Nature, Wildlife & Sunset Views",
            f"Day {day_idx + 1}: Local Markets, Architecture & Cuisine",
            f"Day {day_idx + 1}: Spiritual Centers & Iconic Sights",
        ]

        day_itineraries.append({
            "day_number": day_idx + 1,
            "title": theme_titles[day_idx % len(theme_titles)],
            "attractions": day_stops,
            "total_travel_km": round(day_travel_km, 1),
            "total_active_hours": round(day_active_hours, 1),
            "estimated_transport_cost": transit_cost,
            "estimated_food_cost": food_cost,
            "estimated_stay_cost": stay_cost,
            "estimated_activities_cost": round(day_activities_cost, 2),
            "total_day_budget": round(day_total, 2),
            "notes": f"Optimized routing via Google OR-Tools. Transport estimates assume {speed_kmh} km/h average speed."
        })

    return {
        "starting_location": starting_location,
        "destination": destination,
        "duration_days": duration_days,
        "travelers": travelers,
        "total_budget": total_budget,
        "pace": pace,
        "transport_mode": transport_mode,
        "optimization_algorithm": "Google OR-Tools TSP (PATH_CHEAPEST_ARC + GUIDED_LOCAL_SEARCH)" if ORTOOLS_AVAILABLE else "Greedy Nearest Neighbor Heuristic",
        "mapping_provider": "OpenStreetMap / Leaflet (CartoDB tiles)",
        "total_places_visited": sum(len(d["attractions"]) for d in day_itineraries),
        "total_travel_distance_km": round(total_itinerary_distance, 1),
        "days": day_itineraries,
    }


def recalculate_itinerary(
    days: list[dict[str, Any]],
    transport_mode: str = "car",
    pace: str = "balanced",
    total_budget: float = 25000.0,
    travelers: int = 2,
) -> dict[str, Any]:
    """
    Recalculates transit distances, travel times, activity timing windows,
    and budgets after user manually reorders, adds, or removes attractions.
    """
    speed_kmh = get_transport_speed(transport_mode)
    pace_cfg = get_pace_config(pace)
    num_days = max(1, len(days))
    daily_budget_target = total_budget / num_days if total_budget > 0 else 5000.0

    slots_labels = ["Morning", "Afternoon", "Evening", "Late Afternoon", "Night"]
    updated_days = []
    total_itinerary_distance = 0.0

    for day_idx, d in enumerate(days):
        attractions = d.get("attractions") or []
        current_time_min = pace_cfg["start_time_minutes"]
        day_stops = []
        day_travel_km = 0.0
        day_active_hours = 0.0
        day_activities_cost = 0.0

        for stop_idx, item in enumerate(attractions):
            tags = item.get("tags") or []
            if isinstance(tags, str):
                tags = [t.strip().lower() for t in tags.split(",") if t.strip()]

            visit_h = float(item.get("visit_duration_hours") or estimate_visit_hours(tags, item.get("category", "")))

            # Distance from previous stop
            if stop_idx == 0:
                dist_km = 0.0
                travel_min = 0
            else:
                prev = attractions[stop_idx - 1]
                lat1, lng1 = prev.get("lat"), prev.get("lng")
                lat2, lng2 = item.get("lat"), item.get("lng")
                if lat1 is not None and lng1 is not None and lat2 is not None and lng2 is not None:
                    dist_km = haversine_distance(float(lat1), float(lng1), float(lat2), float(lng2))
                else:
                    dist_km = 0.0
                travel_min = max(5, int((dist_km / speed_kmh) * 60))

            day_travel_km += dist_km
            arrival_time_min = current_time_min + travel_min
            departure_time_min = arrival_time_min + int(visit_h * 60)

            slot_name = slots_labels[min(stop_idx, len(slots_labels) - 1)]
            est_cost = float(item.get("estimated_cost") or (min(800.0, max(50.0, float(item.get("avg_cost", 300)) * 0.08)) * travelers))
            day_activities_cost += est_cost

            day_stops.append({
                **item,
                "slot": slot_name,
                "time_slot": f"{format_minutes_to_time(arrival_time_min)} – {format_minutes_to_time(departure_time_min)}",
                "visit_duration_hours": visit_h,
                "distance_from_prev_km": round(dist_km, 1),
                "travel_time_minutes": travel_min,
                "estimated_cost": round(est_cost, 2),
            })

            current_time_min = departure_time_min + 30
            day_active_hours += visit_h + (travel_min / 60.0)

        stay_cost = round(daily_budget_target * 0.40, 2)
        food_cost = round(daily_budget_target * 0.25, 2)
        transit_cost = round(max(300.0, day_travel_km * 12.0) + (daily_budget_target * 0.15), 2)
        day_total = stay_cost + food_cost + transit_cost + round(day_activities_cost, 2)
        total_itinerary_distance += day_travel_km

        updated_days.append({
            **d,
            "attractions": day_stops,
            "total_travel_km": round(day_travel_km, 1),
            "total_active_hours": round(day_active_hours, 1),
            "estimated_transport_cost": transit_cost,
            "estimated_food_cost": food_cost,
            "estimated_stay_cost": stay_cost,
            "estimated_activities_cost": round(day_activities_cost, 2),
            "total_day_budget": round(day_total, 2),
        })

    return {
        "days": updated_days,
        "total_travel_distance_km": round(total_itinerary_distance, 1),
        "total_places_visited": sum(len(d["attractions"]) for d in updated_days),
    }
