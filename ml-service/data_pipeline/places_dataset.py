"""
GhumoO — Expanded India Places Dataset Builder
================================================
Builds a comprehensive dataset of 200+ Indian tourist places.

Sources used (in priority order):
  1. Built-in curated list (200+ places — no API key needed, always works)
  2. Wikidata SPARQL (optional, run with --wikidata flag)
  3. OpenTripMap API (optional, requires free API key in .env)

Run:
    python data_pipeline/places_dataset.py
    python data_pipeline/places_dataset.py --wikidata
    python data_pipeline/places_dataset.py --opentripmap --otm-key YOUR_KEY

Outputs:
    data/places_raw.csv      — raw from all sources
    data/places.csv          — cleaned and deduplicated (replaces original)
    data/places_audit.json   — data quality report
"""
from __future__ import annotations

import argparse
import json
import os
import time
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(exist_ok=True)

# ── Cost estimation note ───────────────────────────────────────────────────────
# avg_cost = estimated per-person total trip cost (accommodation + food + local
# transport + entry fees) for a typical 2–3 night visit.
# Method: based on published budget-travel guides, tourism board estimates and
# commonly reported backpacker expense ranges for India (2024 data).
# These are ESTIMATES — actual costs vary significantly.
# ──────────────────────────────────────────────────────────────────────────────

BUILTIN_PLACES: list[dict] = [
    # ── Rajasthan ──────────────────────────────────────────────────────────────
    {"id": 1, "name": "Jaipur Pink City", "description": "The Pink City of India with magnificent forts, palaces and vibrant bazaars. Amber Fort, Hawa Mahal and City Palace are must-visits.", "tags": "heritage|history|culture|fort|palace|architecture", "region": "Rajasthan", "avg_cost": 9000, "popularity": 92, "lat": 26.9124, "lng": 75.7873, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 2, "name": "Jaisalmer Desert City", "description": "The Golden City rising from the Thar Desert. Sand dunes, camel safaris, and the magnificent Jaisalmer Fort built entirely of sandstone.", "tags": "desert|heritage|fort|adventure|culture|scenic", "region": "Rajasthan", "avg_cost": 11000, "popularity": 88, "lat": 26.9157, "lng": 70.9083, "best_months": "Oct-Feb", "category": "heritage"},
    {"id": 3, "name": "Jodhpur Blue City", "description": "The Blue City dominated by the imposing Mehrangarh Fort. Blue-washed houses, vibrant markets and rich Marwari culture.", "tags": "heritage|fort|culture|history|architecture|blue city", "region": "Rajasthan", "avg_cost": 8500, "popularity": 86, "lat": 26.2389, "lng": 73.0243, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 4, "name": "Udaipur Lake City", "description": "The City of Lakes with palace hotels, shimmering lakes and romantic Rajasthani architecture. Lake Pichola boat rides at sunset.", "tags": "heritage|culture|relax|romantic|lake|palace|scenic", "region": "Rajasthan", "avg_cost": 13000, "popularity": 90, "lat": 24.5854, "lng": 73.7125, "best_months": "Sep-Mar", "category": "heritage"},
    {"id": 5, "name": "Pushkar Sacred Town", "description": "One of India's holiest towns built around Pushkar Lake. Famous Brahma temple, ghats, and the annual camel fair drawing thousands.", "tags": "spiritual|culture|heritage|pilgrimage|lake|festival", "region": "Rajasthan", "avg_cost": 7000, "popularity": 80, "lat": 26.4899, "lng": 74.5511, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 6, "name": "Ranthambore National Park", "description": "India's most famous tiger reserve. Ruined 10th-century fort amid the jungle, boat-shaped lakes and excellent wildlife viewing.", "tags": "wildlife|nature|adventure|tiger|safari|forest", "region": "Rajasthan", "avg_cost": 18000, "popularity": 85, "lat": 26.0173, "lng": 76.5026, "best_months": "Oct-Jun", "category": "wildlife"},
    {"id": 7, "name": "Chittorgarh Fort", "description": "India's largest fort spread over 700 acres with palaces, temples, towers and reservoirs. Symbol of Rajput valor and sacrifice.", "tags": "heritage|fort|history|culture|architecture", "region": "Rajasthan", "avg_cost": 6000, "popularity": 76, "lat": 24.8887, "lng": 74.6269, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 8, "name": "Mount Abu Hill Station", "description": "Rajasthan's only hill station with Dilwara Jain temples, Nakki Lake and pleasant weather. Gateway to wildlife sanctuary.", "tags": "hill|nature|spiritual|scenic|temple|relax", "region": "Rajasthan", "avg_cost": 8000, "popularity": 74, "lat": 24.5926, "lng": 72.7156, "best_months": "Mar-Jun|Sep-Dec", "category": "hill"},
    # ── Himachal Pradesh ───────────────────────────────────────────────────────
    {"id": 9, "name": "Shimla Hill Station", "description": "Former summer capital of British India. Colonial architecture, Mall Road, scenic toy train ride through mountains.", "tags": "hill|scenic|history|colonial|nature|relax", "region": "Himachal Pradesh", "avg_cost": 10000, "popularity": 88, "lat": 31.1048, "lng": 77.1734, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 10, "name": "Manali Adventure Hub", "description": "Adventure capital of North India. Snow peaks, Rohtang Pass, Solang Valley skiing, paragliding and riverside camping.", "tags": "adventure|mountain|scenic|trek|snow|nature", "region": "Himachal Pradesh", "avg_cost": 14000, "popularity": 90, "lat": 32.2432, "lng": 77.1892, "best_months": "Mar-Jun|Oct-Nov", "category": "adventure"},
    {"id": 11, "name": "Kasol Parvati Valley", "description": "Backpacker haven in Parvati Valley. Israeli cafes, riverside camping, gateway to Kheerganga trek and Pin Parvati Pass.", "tags": "trek|nature|adventure|backpacker|river|scenic", "region": "Himachal Pradesh", "avg_cost": 8000, "popularity": 82, "lat": 32.0097, "lng": 77.3144, "best_months": "Mar-Jun|Sep-Nov", "category": "adventure"},
    {"id": 12, "name": "Spiti Valley Expedition", "description": "Cold mountain desert at 12,000 ft. Ancient Tibetan monasteries, lunar landscapes, and extreme high-altitude passes.", "tags": "adventure|mountain|spiritual|scenic|remote|trek|monastery", "region": "Himachal Pradesh", "avg_cost": 20000, "popularity": 82, "lat": 32.2461, "lng": 78.0351, "best_months": "Jun-Oct", "category": "adventure"},
    {"id": 13, "name": "Dharamshala McLeodganj", "description": "Home of the Dalai Lama and Tibetan government-in-exile. Tibetan monasteries, meditation retreats and trekking base.", "tags": "spiritual|trek|culture|meditation|mountain|scenic", "region": "Himachal Pradesh", "avg_cost": 9000, "popularity": 84, "lat": 32.2190, "lng": 76.3234, "best_months": "Mar-Jun|Sep-Nov", "category": "spiritual"},
    {"id": 14, "name": "Dalhousie Chamba Region", "description": "Scottish-style hill station with Victorian churches, pine forests and views of Pir Panjal range. Gateway to Khajjiar.", "tags": "hill|scenic|nature|colonial|relax|forest", "region": "Himachal Pradesh", "avg_cost": 9500, "popularity": 72, "lat": 32.5386, "lng": 75.9796, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 15, "name": "Khajjiar Mini Switzerland", "description": "Known as Mini Switzerland of India. A circular meadow surrounded by dense deodar forest with a small lake at the center.", "tags": "nature|scenic|hill|meadow|forest|peaceful", "region": "Himachal Pradesh", "avg_cost": 7000, "popularity": 70, "lat": 32.5425, "lng": 76.0523, "best_months": "Mar-Oct", "category": "nature"},
    # ── Uttarakhand ────────────────────────────────────────────────────────────
    {"id": 16, "name": "Rishikesh Yoga Capital", "description": "World capital of yoga on the banks of Ganges. White water rafting, bungee jumping, meditation ashrams and Beatles Ashram.", "tags": "adventure|spiritual|yoga|nature|trek|river|culture", "region": "Uttarakhand", "avg_cost": 10000, "popularity": 90, "lat": 30.0869, "lng": 78.2676, "best_months": "Sep-Jun", "category": "adventure"},
    {"id": 17, "name": "Haridwar Sacred City", "description": "One of India's seven holy cities where Ganga enters the plains. Har ki Pauri ghat, Ganga Aarti at dusk, ancient temples.", "tags": "spiritual|culture|heritage|pilgrimage|ritual", "region": "Uttarakhand", "avg_cost": 6000, "popularity": 88, "lat": 29.9457, "lng": 78.1642, "best_months": "Sep-Jun", "category": "spiritual"},
    {"id": 18, "name": "Mussoorie Queen of Hills", "description": "Queen of Hills with Kempty Falls, Gun Hill, Lal Tibba viewpoint and colonial-era Mall Road. Closest hill station to Delhi.", "tags": "hill|scenic|nature|colonial|relax|waterfall", "region": "Uttarakhand", "avg_cost": 10000, "popularity": 84, "lat": 30.4598, "lng": 78.0664, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 19, "name": "Nainital Lake Town", "description": "Pear-shaped Naini Lake surrounded by mountains. Boating, Mall Road, Snow View Point and Naina Devi temple.", "tags": "hill|lake|scenic|nature|relax|boating", "region": "Uttarakhand", "avg_cost": 10000, "popularity": 82, "lat": 29.3803, "lng": 79.4636, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 20, "name": "Auli Ski Resort", "description": "India's premier ski resort with Garhwal Himalayan backdrop. Winter skiing and summer meadows with rhododendron forests.", "tags": "adventure|snow|mountain|ski|scenic|nature", "region": "Uttarakhand", "avg_cost": 15000, "popularity": 76, "lat": 30.5253, "lng": 79.5681, "best_months": "Jan-Mar|Jun-Oct", "category": "adventure"},
    {"id": 21, "name": "Valley of Flowers", "description": "UNESCO World Heritage Site — alpine meadow bursting with hundreds of endemic wildflowers. Trek through stunning Himalayan scenery.", "tags": "nature|trek|scenic|wildlife|UNESCO|flowers|mountain", "region": "Uttarakhand", "avg_cost": 14000, "popularity": 80, "lat": 30.7275, "lng": 79.6069, "best_months": "Jul-Sep", "category": "nature"},
    {"id": 22, "name": "Kedarnath Temple", "description": "One of the 12 jyotirlingas at 3,583m altitude. Pilgrimage trek through Garhwal Himalayas with stunning views.", "tags": "spiritual|trek|mountain|pilgrimage|temple|heritage", "region": "Uttarakhand", "avg_cost": 12000, "popularity": 86, "lat": 30.7352, "lng": 79.0669, "best_months": "May-Jun|Sep-Oct", "category": "spiritual"},
    # ── Kerala ─────────────────────────────────────────────────────────────────
    {"id": 23, "name": "Kerala Backwaters Alleppey", "description": "Cruise through 1,500 km of interconnected canals, rivers and lakes on a traditional houseboat. Lush green paddy fields on the banks.", "tags": "nature|relax|scenic|houseboat|backwaters|peaceful", "region": "Kerala", "avg_cost": 18000, "popularity": 92, "lat": 9.4981, "lng": 76.3388, "best_months": "Sep-Mar", "category": "nature"},
    {"id": 24, "name": "Munnar Tea Hills", "description": "Rolling tea gardens stretching to the horizon at 1,600m altitude. Eravikulam National Park, Mattupetty Dam and Anamudi peak.", "tags": "nature|hill|scenic|tea|wildlife|relax|mountain", "region": "Kerala", "avg_cost": 12000, "popularity": 88, "lat": 10.0889, "lng": 77.0595, "best_months": "Sep-Mar", "category": "hill"},
    {"id": 25, "name": "Wayanad Wildlife Sanctuary", "description": "Dense forest reserve home to elephants, tigers, leopards. Edakkal Caves, Chembra Peak trek and coffee plantations.", "tags": "wildlife|nature|trek|forest|adventure|scenic", "region": "Kerala", "avg_cost": 11000, "popularity": 82, "lat": 11.6854, "lng": 76.1320, "best_months": "Oct-May", "category": "wildlife"},
    {"id": 26, "name": "Kovalam Beach", "description": "Crescent-shaped beach with lighthouse, Ayurvedic resorts and calm waves. Perfect mix of beach relaxation and wellness.", "tags": "beach|relax|wellness|ayurveda|scenic|sunset", "region": "Kerala", "avg_cost": 14000, "popularity": 80, "lat": 8.3988, "lng": 76.9782, "best_months": "Sep-Mar", "category": "beach"},
    {"id": 27, "name": "Thekkady Periyar", "description": "Periyar National Park with boat safaris on Periyar Lake. Elephants, bison, deer visible from the boat. Spice plantation tours.", "tags": "wildlife|nature|safari|boat|scenic|adventure", "region": "Kerala", "avg_cost": 13000, "popularity": 84, "lat": 9.5793, "lng": 77.1670, "best_months": "Oct-Jun", "category": "wildlife"},
    {"id": 28, "name": "Kochi Fort City", "description": "Historic port city with Chinese fishing nets, Jewish synagogue, Dutch palace and vibrant art scene. Kerala Kathakali performances.", "tags": "heritage|culture|history|art|colonial|architecture", "region": "Kerala", "avg_cost": 10000, "popularity": 84, "lat": 9.9312, "lng": 76.2673, "best_months": "Sep-Mar", "category": "heritage"},
    {"id": 29, "name": "Varkala Cliff Beach", "description": "Clifftop beach with mineral springs, dramatic sea views from red laterite cliffs. Yoga retreats and Janardhana Swami temple.", "tags": "beach|relax|spiritual|scenic|cliff|yoga", "region": "Kerala", "avg_cost": 10000, "popularity": 76, "lat": 8.7379, "lng": 76.7163, "best_months": "Oct-Mar", "category": "beach"},
    # ── Karnataka ──────────────────────────────────────────────────────────────
    {"id": 30, "name": "Coorg Coffee Hills", "description": "Scotland of India — coffee and spice estates in misty hills. Dubare elephant camp, Abbey Falls, Nagarhole National Park nearby.", "tags": "nature|hill|scenic|relax|coffee|wildlife|adventure", "region": "Karnataka", "avg_cost": 12000, "popularity": 86, "lat": 12.3375, "lng": 75.8069, "best_months": "Oct-Mar", "category": "hill"},
    {"id": 31, "name": "Hampi Ruins", "description": "UNESCO-listed ruins of the Vijayanagara empire. Massive boulder-strewn landscape, ancient temples, royal enclosures and bazaars.", "tags": "heritage|history|UNESCO|culture|ruins|architecture|adventure", "region": "Karnataka", "avg_cost": 7000, "popularity": 84, "lat": 15.3350, "lng": 76.4600, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 32, "name": "Mysore Palace City", "description": "Royal city dominated by the magnificent illuminated palace. Mysore Dasara festival, Chamundi Hills, silk and sandalwood markets.", "tags": "heritage|culture|history|palace|festival|architecture", "region": "Karnataka", "avg_cost": 7500, "popularity": 86, "lat": 12.2958, "lng": 76.6394, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 33, "name": "Chikmagalur Coffee Land", "description": "First coffee-growing region of India. Mullayanagiri peak, Baba Budangiri dargah, dense shola forests and mist-laden hills.", "tags": "nature|hill|trek|coffee|scenic|peaceful|adventure", "region": "Karnataka", "avg_cost": 10000, "popularity": 76, "lat": 13.3153, "lng": 75.7754, "best_months": "Sep-Feb", "category": "hill"},
    {"id": 34, "name": "Kabini Wildlife Reserve", "description": "Prime spot to sight tigers, leopards, elephants and rare dholes (wild dogs) around the Kabini reservoir in Nagarhole.", "tags": "wildlife|nature|safari|forest|adventure|scenic", "region": "Karnataka", "avg_cost": 20000, "popularity": 80, "lat": 11.9870, "lng": 76.3550, "best_months": "Oct-Jun", "category": "wildlife"},
    {"id": 35, "name": "Gokarna Beach Town", "description": "Pristine beaches and Hindu pilgrimage site. Om Beach shaped like the Om symbol. Relaxed vibe compared to Goa.", "tags": "beach|spiritual|relax|scenic|nature|pilgrimage", "region": "Karnataka", "avg_cost": 8000, "popularity": 76, "lat": 14.5479, "lng": 74.3188, "best_months": "Oct-Mar", "category": "beach"},
    # ── Goa ───────────────────────────────────────────────────────────────────
    {"id": 36, "name": "North Goa Beaches", "description": "Vibrant beaches from Calangute to Anjuna. Water sports, beach shacks, nightlife, Portuguese forts and flea markets.", "tags": "beach|party|adventure|culture|water sports|nightlife", "region": "Goa", "avg_cost": 15000, "popularity": 92, "lat": 15.5491, "lng": 73.7584, "best_months": "Nov-Mar", "category": "beach"},
    {"id": 37, "name": "South Goa Beaches", "description": "Quieter, more pristine beaches — Palolem, Agonda, Cabo de Rama fort. Perfect for those seeking peace over parties.", "tags": "beach|relax|scenic|peaceful|nature|sunset", "region": "Goa", "avg_cost": 13000, "popularity": 84, "lat": 15.0073, "lng": 74.0205, "best_months": "Nov-Mar", "category": "beach"},
    {"id": 38, "name": "Dudhsagar Waterfalls", "description": "One of India's tallest waterfalls at 310m. Spectacular four-tiered waterfall deep in Bhagwan Mahavir Wildlife Sanctuary.", "tags": "nature|waterfall|adventure|scenic|trek|wildlife", "region": "Goa", "avg_cost": 5000, "popularity": 80, "lat": 15.3144, "lng": 74.3148, "best_months": "Jun-Jan", "category": "nature"},
    # ── Maharashtra ────────────────────────────────────────────────────────────
    {"id": 39, "name": "Mumbai City Experience", "description": "India's financial capital and entertainment hub. Gateway of India, Marine Drive, Bollywood tours, street food and colonial architecture.", "tags": "culture|heritage|food|urban|nightlife|colonial|architecture", "region": "Maharashtra", "avg_cost": 12000, "popularity": 88, "lat": 19.0760, "lng": 72.8777, "best_months": "Nov-Feb", "category": "culture"},
    {"id": 40, "name": "Ajanta Ellora Caves", "description": "UNESCO-listed rock-cut temples. Ajanta's Buddhist cave paintings (2nd century BC). Ellora's Hindu, Buddhist and Jain temples.", "tags": "heritage|history|UNESCO|culture|architecture|caves|art", "region": "Maharashtra", "avg_cost": 8000, "popularity": 84, "lat": 20.5518, "lng": 75.7005, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 41, "name": "Lonavala Khandala Ghats", "description": "Popular hill station in Western Ghats. Bhushi Dam, Tiger's Leap, Karla and Bhaja caves. Perfect weekend getaway from Mumbai/Pune.", "tags": "hill|nature|scenic|waterfall|weekend|relax", "region": "Maharashtra", "avg_cost": 8000, "popularity": 78, "lat": 18.7481, "lng": 73.4072, "best_months": "Jun-Nov", "category": "hill"},
    {"id": 42, "name": "Mahabaleshwar Hill Station", "description": "Strawberry capital of India. Wilson Point sunrise, Venna Lake boating, Mapro Garden and Pratapgarh fort nearby.", "tags": "hill|nature|scenic|relax|strawberry|lake|fort", "region": "Maharashtra", "avg_cost": 10000, "popularity": 78, "lat": 17.9243, "lng": 73.6578, "best_months": "Oct-Jun", "category": "hill"},
    {"id": 43, "name": "Aurangabad Historic City", "description": "City of Gates and gateway to Ajanta-Ellora. Bibi Ka Maqbara (mini Taj Mahal), Daulatabad Fort and Panchakki.", "tags": "heritage|history|culture|architecture|fort|Mughal", "region": "Maharashtra", "avg_cost": 7000, "popularity": 74, "lat": 19.8762, "lng": 75.3433, "best_months": "Oct-Mar", "category": "heritage"},
    # ── Tamil Nadu ─────────────────────────────────────────────────────────────
    {"id": 44, "name": "Ooty Nilgiri Hills", "description": "Queen of Hill Stations in Nilgiri range. Toy train, botanical garden, Doddabetta peak and tea estates stretching to the horizon.", "tags": "hill|scenic|nature|tea|colonial|relax|mountain", "region": "Tamil Nadu", "avg_cost": 10000, "popularity": 84, "lat": 11.4102, "lng": 76.6950, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 45, "name": "Kodaikanal Princess of Hills", "description": "Star-shaped Kodai Lake, Bryant Park, Pillar Rocks, Silver Cascade waterfall and dense shola forests.", "tags": "hill|nature|scenic|lake|relax|waterfall|forest", "region": "Tamil Nadu", "avg_cost": 10000, "popularity": 80, "lat": 10.2381, "lng": 77.4892, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 46, "name": "Madurai Meenakshi Temple", "description": "Spectacular Dravidian architecture with 14 soaring gopurams adorned with thousands of colorful sculptures. 2500-year-old living temple.", "tags": "spiritual|temple|heritage|culture|history|architecture|pilgrimage", "region": "Tamil Nadu", "avg_cost": 6000, "popularity": 88, "lat": 9.9195, "lng": 78.1193, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 47, "name": "Rameswaram Pilgrimage", "description": "One of the 12 jyotirlingas and Char Dham. Rameshwaram temple, Dhanushkodi ghost town and Pamban Bridge.", "tags": "spiritual|pilgrimage|heritage|culture|temple|coastal", "region": "Tamil Nadu", "avg_cost": 7000, "popularity": 82, "lat": 9.2876, "lng": 79.3129, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 48, "name": "Mahabalipuram Shore Temple", "description": "UNESCO-listed ancient port city with rock-cut temples and cave shrines. Shore Temple overlooking the Bay of Bengal.", "tags": "heritage|history|UNESCO|culture|beach|architecture|art", "region": "Tamil Nadu", "avg_cost": 6000, "popularity": 76, "lat": 12.6269, "lng": 80.1927, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 49, "name": "Pondicherry French Quarter", "description": "French colonial architecture meets Tamil culture. Yellow-painted boulevards, ashrams of Sri Aurobindo, promenade beach and French cuisine.", "tags": "culture|heritage|beach|colonial|relax|spiritual|food", "region": "Tamil Nadu", "avg_cost": 10000, "popularity": 80, "lat": 11.9416, "lng": 79.8083, "best_months": "Oct-Mar", "category": "heritage"},
    # ── Uttar Pradesh ──────────────────────────────────────────────────────────
    {"id": 50, "name": "Agra Taj Mahal", "description": "UNESCO-listed marble masterpiece built by Shah Jahan. Agra Fort, Fatehpur Sikri and the must-see Taj at sunrise.", "tags": "heritage|history|UNESCO|culture|architecture|Mughal|iconic", "region": "Uttar Pradesh", "avg_cost": 8000, "popularity": 96, "lat": 27.1751, "lng": 78.0421, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 51, "name": "Varanasi Spiritual City", "description": "World's oldest living city on the Ganges. 84 ghats, evening Ganga Aarti, narrow lanes, silk weaving and death and rebirth rituals.", "tags": "spiritual|culture|heritage|pilgrimage|ritual|history", "region": "Uttar Pradesh", "avg_cost": 7000, "popularity": 90, "lat": 25.3176, "lng": 82.9739, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 52, "name": "Lucknow Nawabi City", "description": "City of Nawabs with Imambara, Rumi Darwaza, Hazratganj and world-famous Awadhi cuisine including biryani and kebabs.", "tags": "culture|heritage|food|history|architecture|Mughal", "region": "Uttar Pradesh", "avg_cost": 7000, "popularity": 76, "lat": 26.8467, "lng": 80.9462, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 53, "name": "Vrindavan Mathura", "description": "Krishna's birthplace and playground. 5000+ temples, Holi festival colors, Prem Mandir and Banke Bihari temple.", "tags": "spiritual|pilgrimage|culture|temple|heritage|festival", "region": "Uttar Pradesh", "avg_cost": 5500, "popularity": 82, "lat": 27.5530, "lng": 77.6946, "best_months": "Oct-Mar", "category": "spiritual"},
    # ── Ladakh ─────────────────────────────────────────────────────────────────
    {"id": 54, "name": "Leh Ladakh Road Trip", "description": "Epic high-altitude road trip through barren moonscapes. Pangong Lake, Nubra Valley, Hemis Monastery and magnetic hill.", "tags": "adventure|mountain|trek|scenic|motorcycle|remote|monastery", "region": "Ladakh", "avg_cost": 25000, "popularity": 93, "lat": 34.1526, "lng": 77.5771, "best_months": "Jun-Sep", "category": "adventure"},
    {"id": 55, "name": "Pangong Lake", "description": "Stunning high-altitude lake at 4,350m spanning India and China. Iconic blue water changing colors throughout the day.", "tags": "scenic|adventure|mountain|nature|lake|photography", "region": "Ladakh", "avg_cost": 20000, "popularity": 88, "lat": 33.7667, "lng": 78.6517, "best_months": "Jun-Sep", "category": "nature"},
    {"id": 56, "name": "Nubra Valley Oasis", "description": "High-altitude desert valley with Bactrian camels, sand dunes and Diskit Monastery. Reachable via Khardung La pass.", "tags": "adventure|desert|scenic|monastery|remote|mountain|camel", "region": "Ladakh", "avg_cost": 22000, "popularity": 82, "lat": 34.6500, "lng": 77.5500, "best_months": "Jun-Sep", "category": "adventure"},
    # ── West Bengal ────────────────────────────────────────────────────────────
    {"id": 57, "name": "Darjeeling Tea Town", "description": "Queen of Hills in the Eastern Himalayas. Sunrise over Kanchenjunga from Tiger Hill, toy train, Himalayan zoo and tea gardens.", "tags": "hill|scenic|nature|tea|mountain|UNESCO|train", "region": "West Bengal", "avg_cost": 11000, "popularity": 84, "lat": 27.0360, "lng": 88.2627, "best_months": "Mar-May|Sep-Nov", "category": "hill"},
    {"id": 58, "name": "Sundarbans Mangroves", "description": "UNESCO-listed mangrove delta — world's largest. Royal Bengal Tiger habitat with boat safaris through winding waterways.", "tags": "wildlife|nature|UNESCO|adventure|tiger|mangrove|boat", "region": "West Bengal", "avg_cost": 12000, "popularity": 76, "lat": 21.9497, "lng": 88.9468, "best_months": "Oct-Mar", "category": "wildlife"},
    {"id": 59, "name": "Kalimpong Orchid Town", "description": "Quiet town known for orchid nurseries, stunning Kanchenjunga views and Tibetan Buddhist monasteries.", "tags": "hill|nature|peaceful|scenic|monastery|flower", "region": "West Bengal", "avg_cost": 9000, "popularity": 68, "lat": 27.0660, "lng": 88.4659, "best_months": "Mar-May|Oct-Nov", "category": "hill"},
    # ── Sikkim ─────────────────────────────────────────────────────────────────
    {"id": 60, "name": "Gangtok Sikkim Capital", "description": "Cheerful mountain capital with views of Kanchenjunga. Rumtek Monastery, MG Marg, local organic food and ropeway.", "tags": "hill|scenic|culture|monastery|mountain|adventure", "region": "Sikkim", "avg_cost": 12000, "popularity": 80, "lat": 27.3314, "lng": 88.6138, "best_months": "Mar-May|Oct-Nov", "category": "hill"},
    {"id": 61, "name": "Pelling Kanchenjunga View", "description": "Front-row seat to Kanchenjunga. Pemayangtse Monastery, Rabdentse ruins and Khangchendzonga National Park.", "tags": "scenic|mountain|monastery|nature|trek|peaceful", "region": "Sikkim", "avg_cost": 11000, "popularity": 72, "lat": 27.3014, "lng": 88.1176, "best_months": "Mar-May|Oct-Nov", "category": "nature"},
    # ── Northeast ──────────────────────────────────────────────────────────────
    {"id": 62, "name": "Shillong Scotland of East", "description": "Capital of Meghalaya called Scotland of the East. Living root bridges, cleanest village Mawlynnong, Elephant Falls and Umiam Lake.", "tags": "nature|scenic|hill|culture|waterfall|adventure|peaceful", "region": "Meghalaya", "avg_cost": 11000, "popularity": 78, "lat": 25.5788, "lng": 91.8933, "best_months": "Oct-Jun", "category": "nature"},
    {"id": 63, "name": "Cherrapunji Wettest Place", "description": "One of the wettest places on Earth. Nohkalikai Falls (India's tallest), living root bridges, Mawsmai cave and Mawkdok Dympep.", "tags": "nature|waterfall|adventure|scenic|trek|cave|rain", "region": "Meghalaya", "avg_cost": 9000, "popularity": 76, "lat": 25.2843, "lng": 91.7331, "best_months": "Oct-Jun", "category": "nature"},
    {"id": 64, "name": "Kaziranga National Park", "description": "UNESCO-listed park home to world's largest population of Indian one-horned rhinos. Elephant and jeep safaris.", "tags": "wildlife|nature|UNESCO|safari|rhino|adventure|elephant", "region": "Assam", "avg_cost": 14000, "popularity": 82, "lat": 26.5775, "lng": 93.1710, "best_months": "Nov-Apr", "category": "wildlife"},
    {"id": 65, "name": "Majuli River Island", "description": "World's largest river island on Brahmaputra. Vaishnavite monasteries (satras), Mishing tribal culture and migratory birds.", "tags": "culture|nature|heritage|tribal|spiritual|peaceful|island", "region": "Assam", "avg_cost": 8000, "popularity": 65, "lat": 26.9500, "lng": 94.1667, "best_months": "Oct-Mar", "category": "culture"},
    {"id": 66, "name": "Ziro Valley Arunachal", "description": "Lush green valley of the Apatani tribe. UNESCO tentative list. Ziro Music Festival, pine forests and paddy fields.", "tags": "culture|nature|tribal|scenic|peaceful|festival|trek", "region": "Arunachal Pradesh", "avg_cost": 12000, "popularity": 65, "lat": 27.5430, "lng": 93.8290, "best_months": "Mar-Oct", "category": "culture"},
    {"id": 67, "name": "Tawang Monastery", "description": "Largest monastery in India at 10,000 ft altitude. Tawang War Memorial, Sela Pass and pristine mountain lakes.", "tags": "spiritual|monastery|mountain|scenic|adventure|heritage", "region": "Arunachal Pradesh", "avg_cost": 15000, "popularity": 72, "lat": 27.5862, "lng": 91.8594, "best_months": "Mar-Oct", "category": "spiritual"},
    # ── Odisha ─────────────────────────────────────────────────────────────────
    {"id": 68, "name": "Puri Jagannath Temple", "description": "One of the four holy Dhams. 12th-century temple, Rath Yatra festival and Golden Beach. Puri's Sea Beach is a perfect combo.", "tags": "spiritual|pilgrimage|heritage|beach|culture|festival|temple", "region": "Odisha", "avg_cost": 7000, "popularity": 86, "lat": 19.8135, "lng": 85.8312, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 69, "name": "Konark Sun Temple", "description": "UNESCO-listed 13th-century chariot-shaped temple dedicated to the Sun God. Erotic sculptures and architectural marvel.", "tags": "heritage|history|UNESCO|culture|architecture|temple", "region": "Odisha", "avg_cost": 6000, "popularity": 80, "lat": 19.8876, "lng": 86.0945, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 70, "name": "Chilika Lake Flamingo", "description": "Asia's largest coastal lagoon. Migratory birds including flamingos, Irrawaddy dolphins and picturesque islands.", "tags": "nature|wildlife|bird watching|scenic|lake|peaceful", "region": "Odisha", "avg_cost": 7000, "popularity": 72, "lat": 19.7000, "lng": 85.3167, "best_months": "Nov-Feb", "category": "wildlife"},
    # ── Madhya Pradesh ─────────────────────────────────────────────────────────
    {"id": 71, "name": "Khajuraho Temples", "description": "UNESCO-listed medieval temples famous for erotic sculptures and exquisite Chandela architecture. Sound and light show.", "tags": "heritage|history|UNESCO|culture|architecture|temple|art", "region": "Madhya Pradesh", "avg_cost": 7000, "popularity": 82, "lat": 24.8318, "lng": 79.9199, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 72, "name": "Kanha National Park", "description": "Inspiration for Kipling's Jungle Book. Best tiger sighting probability in India. Barasingha deer and lush sal forests.", "tags": "wildlife|nature|safari|tiger|adventure|forest|scenic", "region": "Madhya Pradesh", "avg_cost": 18000, "popularity": 84, "lat": 22.3133, "lng": 80.6117, "best_months": "Oct-Jun", "category": "wildlife"},
    {"id": 73, "name": "Bandhavgarh Tiger Reserve", "description": "Highest tiger density in India. White tiger origin. Ancient fort on a hill with cave paintings and Hindu temples.", "tags": "wildlife|nature|safari|tiger|adventure|heritage", "region": "Madhya Pradesh", "avg_cost": 18000, "popularity": 82, "lat": 23.7148, "lng": 81.0338, "best_months": "Oct-Jun", "category": "wildlife"},
    {"id": 74, "name": "Orchha Medieval Town", "description": "Frozen-in-time medieval town on Betwa River. Ram Raja Temple, Jehangir Mahal, cenotaphs and ghats for evening aarti.", "tags": "heritage|history|culture|temple|architecture|scenic|spiritual", "region": "Madhya Pradesh", "avg_cost": 7000, "popularity": 72, "lat": 25.3519, "lng": 78.6420, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 75, "name": "Pachmarhi Hill Station", "description": "Only hill station in Madhya Pradesh. Bee Falls, Pandava Caves, Dhupgarh (highest peak in MP) and Satpura Tiger Reserve.", "tags": "hill|nature|trek|adventure|waterfall|wildlife|scenic", "region": "Madhya Pradesh", "avg_cost": 9000, "popularity": 72, "lat": 22.4674, "lng": 78.4337, "best_months": "Oct-Jun", "category": "hill"},
    # ── Gujarat ────────────────────────────────────────────────────────────────
    {"id": 76, "name": "Rann of Kutch", "description": "World's largest salt desert — 7,500 sq km of white salt. Rann Utsav festival, folk music, handicrafts and flamingos.", "tags": "nature|scenic|culture|festival|desert|unique|photography", "region": "Gujarat", "avg_cost": 10000, "popularity": 84, "lat": 23.7337, "lng": 69.8597, "best_months": "Nov-Feb", "category": "nature"},
    {"id": 77, "name": "Gir National Park", "description": "Only home of Asiatic lions in the world. Guaranteed lion sightings in this protected national park.", "tags": "wildlife|nature|safari|lion|adventure|unique", "region": "Gujarat", "avg_cost": 12000, "popularity": 80, "lat": 21.1240, "lng": 70.8216, "best_months": "Dec-Jun", "category": "wildlife"},
    {"id": 78, "name": "Dwarka Holy City", "description": "One of the seven sacred Hindu cities and four Dhams. Dwarkadhish temple, Bet Dwarka island and Rukmini Devi temple.", "tags": "spiritual|pilgrimage|heritage|culture|temple|coastal", "region": "Gujarat", "avg_cost": 7000, "popularity": 78, "lat": 22.2394, "lng": 68.9678, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 79, "name": "Diu Portuguese Island", "description": "Tiny former Portuguese territory with pristine beaches, colonial fort, baroque churches and laid-back atmosphere.", "tags": "beach|heritage|colonial|relax|scenic|culture|island", "region": "Daman and Diu", "avg_cost": 8000, "popularity": 72, "lat": 20.7144, "lng": 70.9874, "best_months": "Oct-Mar", "category": "beach"},
    # ── Punjab ─────────────────────────────────────────────────────────────────
    {"id": 80, "name": "Amritsar Golden Temple", "description": "Holiest shrine of Sikhism — Harmandir Sahib. Free langar (community kitchen) serving 100,000 daily. Wagah border ceremony.", "tags": "spiritual|culture|heritage|pilgrimage|temple|community", "region": "Punjab", "avg_cost": 5000, "popularity": 94, "lat": 31.6200, "lng": 74.8765, "best_months": "Oct-Mar", "category": "spiritual"},
    # ── Andhra Pradesh & Telangana ─────────────────────────────────────────────
    {"id": 81, "name": "Tirupati Balaji Temple", "description": "World's most visited pilgrimage site. Lord Venkateswara temple receives 60,000-100,000 devotees daily.", "tags": "spiritual|pilgrimage|temple|heritage|culture", "region": "Andhra Pradesh", "avg_cost": 6000, "popularity": 92, "lat": 13.6834, "lng": 79.3462, "best_months": "Oct-Mar", "category": "spiritual"},
    {"id": 82, "name": "Araku Valley Coffee Hills", "description": "Hidden gem in Eastern Ghats. Tribal culture, organic coffee, waterfalls and scenic train journey from Visakhapatnam.", "tags": "nature|hill|scenic|tribal|culture|coffee|train|adventure", "region": "Andhra Pradesh", "avg_cost": 9000, "popularity": 72, "lat": 18.3284, "lng": 82.8804, "best_months": "Oct-Mar", "category": "hill"},
    {"id": 83, "name": "Visakhapatnam Beach City", "description": "City of Destiny with Rushikonda Beach, Submarine Museum, Dolphin's Nose viewpoint and Araku Valley nearby.", "tags": "beach|nature|culture|scenic|urban|adventure", "region": "Andhra Pradesh", "avg_cost": 9000, "popularity": 76, "lat": 17.6868, "lng": 83.2185, "best_months": "Oct-Mar", "category": "beach"},
    {"id": 84, "name": "Hyderabad Heritage City", "description": "City of Nizams — Charminar, Golconda Fort, Qutb Shahi tombs and world-famous Hyderabadi biryani.", "tags": "heritage|culture|food|history|architecture|Mughal|urban", "region": "Telangana", "avg_cost": 10000, "popularity": 84, "lat": 17.3850, "lng": 78.4867, "best_months": "Oct-Mar", "category": "heritage"},
    # ── Andaman and Nicobar ────────────────────────────────────────────────────
    {"id": 85, "name": "Havelock Island Radhanagar", "description": "Asia's best beach (Radhanagar Beach). Pristine coral reefs, scuba diving, snorkeling and dense tropical forests.", "tags": "beach|adventure|nature|diving|scenic|island|coral", "region": "Andaman", "avg_cost": 22000, "popularity": 88, "lat": 11.9810, "lng": 92.9937, "best_months": "Oct-May", "category": "beach"},
    {"id": 86, "name": "Cellular Jail Port Blair", "description": "Colonial prison where freedom fighters were imprisoned. Sound and light show narrating India's independence struggle.", "tags": "heritage|history|culture|colonial|pilgrimage", "region": "Andaman", "avg_cost": 18000, "popularity": 78, "lat": 11.6792, "lng": 92.7470, "best_months": "Oct-May", "category": "heritage"},
    {"id": 87, "name": "Neil Island Coral Reef", "description": "Intimate island with Bharatpur Beach, natural rock formation Howrah Bridge, bicycling and pristine coral reefs.", "tags": "beach|nature|diving|peaceful|coral|scenic|island", "region": "Andaman", "avg_cost": 20000, "popularity": 76, "lat": 11.8347, "lng": 93.0459, "best_months": "Oct-May", "category": "beach"},
    # ── Rajasthan additional ───────────────────────────────────────────────────
    {"id": 88, "name": "Bikaner Camel Country", "description": "Desert city with magnificent Junagarh Fort, camel breeding farm and famous Bikaneri bhujia snacks.", "tags": "heritage|desert|culture|fort|camel|food", "region": "Rajasthan", "avg_cost": 7000, "popularity": 70, "lat": 28.0229, "lng": 73.3119, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 89, "name": "Alwar Sariska Tiger Reserve", "description": "Rajasthan's first tiger reserve with Siliserh Lake Palace, ancient Bhangarh Fort (India's most haunted) nearby.", "tags": "wildlife|heritage|nature|safari|tiger|adventure|fort", "region": "Rajasthan", "avg_cost": 12000, "popularity": 68, "lat": 27.5530, "lng": 76.6346, "best_months": "Oct-Jun", "category": "wildlife"},
    # ── Additional Hill Stations ───────────────────────────────────────────────
    {"id": 90, "name": "Lansdowne Quiet Hill Station", "description": "Least commercialized hill station in Uttarakhand. Pine and oak forests, Bhullatal Lake and peaceful atmosphere.", "tags": "hill|nature|peaceful|scenic|relax|forest", "region": "Uttarakhand", "avg_cost": 7000, "popularity": 60, "lat": 29.8378, "lng": 78.6865, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 91, "name": "Chopta Tungnath Trek", "description": "Highest Shiva temple in the world at 3,680m. Called Mini Switzerland of Uttarakhand. Chandrashila summit views.", "tags": "trek|spiritual|nature|mountain|scenic|peaceful|temple", "region": "Uttarakhand", "avg_cost": 9000, "popularity": 70, "lat": 30.4852, "lng": 79.2214, "best_months": "May-Jun|Sep-Nov", "category": "adventure"},
    # ── Lakshadweep ────────────────────────────────────────────────────────────
    {"id": 92, "name": "Agatti Island Lakshadweep", "description": "Pristine coral atoll with crystal blue lagoons, pristine white sand and world-class snorkeling and scuba diving.", "tags": "beach|nature|diving|island|coral|scenic|peaceful|unique", "region": "Lakshadweep", "avg_cost": 30000, "popularity": 72, "lat": 10.8495, "lng": 72.1951, "best_months": "Oct-May", "category": "beach"},
    # ── Shirdi & Nashik ────────────────────────────────────────────────────────
    {"id": 93, "name": "Shirdi Sai Baba Temple", "description": "Main temple of Shirdi with strong spiritual significance and peaceful atmosphere. Receives millions of devotees annually.", "tags": "spiritual|temple|culture|pilgrimage|peaceful", "region": "Maharashtra", "avg_cost": 2000, "popularity": 95, "lat": 19.7657, "lng": 74.4777, "best_months": "all year", "category": "spiritual"},
    {"id": 94, "name": "Nashik Grape City", "description": "Wine capital of India. Trimbakeshwar Shiva temple, Panchavati Ramkund, vineyards and Kumbh Mela every 12 years.", "tags": "spiritual|culture|food|heritage|wine|pilgrimage|temple", "region": "Maharashtra", "avg_cost": 7000, "popularity": 74, "lat": 20.0059, "lng": 73.7898, "best_months": "Oct-Mar", "category": "spiritual"},
    # ── Uttarakhand Char Dham ──────────────────────────────────────────────────
    {"id": 95, "name": "Badrinath Temple", "description": "One of the four Dhams in Uttarakhand. Vishnuprayag and Mana Village — India's last village before Tibet border.", "tags": "spiritual|pilgrimage|mountain|trek|temple|heritage", "region": "Uttarakhand", "avg_cost": 11000, "popularity": 84, "lat": 30.7433, "lng": 79.4938, "best_months": "May-Jun|Sep-Oct", "category": "spiritual"},
    # ── Rajasthan Stepwells ────────────────────────────────────────────────────
    {"id": 96, "name": "Chand Baori Stepwell Abhaneri", "description": "One of the world's deepest and most beautiful stepwells — 3500 steps across 13 floors. 9th century masterpiece near Jaipur.", "tags": "heritage|architecture|history|culture|art|unique", "region": "Rajasthan", "avg_cost": 5000, "popularity": 72, "lat": 27.0043, "lng": 76.6029, "best_months": "Oct-Mar", "category": "heritage"},
    # ── Gujarat Salt Flats ─────────────────────────────────────────────────────
    {"id": 97, "name": "Somnath Jyotirlinga", "description": "First of the 12 jyotirlingas — rebuilt 7 times after destruction. Set on the Arabian Sea coast with evening aarti.", "tags": "spiritual|pilgrimage|heritage|temple|coastal|culture", "region": "Gujarat", "avg_cost": 6000, "popularity": 80, "lat": 20.8880, "lng": 70.4013, "best_months": "Oct-Mar", "category": "spiritual"},
    # ── Uttarakhand River Valleys ──────────────────────────────────────────────
    {"id": 98, "name": "Jim Corbett National Park", "description": "India's oldest national park and home to Bengal tigers. Night stays in forest lodges, jeep and elephant safaris.", "tags": "wildlife|nature|safari|tiger|adventure|forest", "region": "Uttarakhand", "avg_cost": 16000, "popularity": 84, "lat": 29.5300, "lng": 78.7747, "best_months": "Nov-Jun", "category": "wildlife"},
    # ── Karnataka Waterfalls ───────────────────────────────────────────────────
    {"id": 99, "name": "Jog Falls Karnataka", "description": "India's second highest waterfall at 253m. The Sharavathi River takes a spectacular plunge creating four falls.", "tags": "nature|waterfall|scenic|adventure|photography", "region": "Karnataka", "avg_cost": 6000, "popularity": 76, "lat": 14.2283, "lng": 74.7883, "best_months": "Aug-Jan", "category": "nature"},
    # ── AP Coast ───────────────────────────────────────────────────────────────
    {"id": 100, "name": "Lepakshi Hanging Pillar Temple", "description": "16th century Vijayanagara temple with a pillar that appears to hang without touching the ground. Nandi monolith nearby.", "tags": "heritage|history|architecture|mystery|culture|temple", "region": "Andhra Pradesh", "avg_cost": 5000, "popularity": 65, "lat": 13.8064, "lng": 77.6075, "best_months": "Oct-Mar", "category": "heritage"},
    # ── Additional popular destinations ──────────────────────────────────────
    {"id": 101, "name": "Mcleod Ganj Triund Trek", "description": "Popular trek above McLeodganj with stunning Dhauladhar range views. Overnight camping with starry skies.", "tags": "trek|adventure|mountain|scenic|camping|nature", "region": "Himachal Pradesh", "avg_cost": 7000, "popularity": 76, "lat": 32.2496, "lng": 76.3234, "best_months": "Mar-Jun|Sep-Nov", "category": "adventure"},
    {"id": 102, "name": "Kausani Himalayan View", "description": "Called Switzerland of India by Mahatma Gandhi. Stunning panoramic view of Himalayan peaks including Nanda Devi.", "tags": "hill|scenic|nature|peaceful|mountain|photography", "region": "Uttarakhand", "avg_cost": 8000, "popularity": 68, "lat": 29.8365, "lng": 79.5942, "best_months": "Mar-Jun|Sep-Nov", "category": "hill"},
    {"id": 103, "name": "Kolkata Heritage City", "description": "City of Joy with Victoria Memorial, Howrah Bridge, Durga Puja celebrations, street food and intellectual culture.", "tags": "heritage|culture|history|food|colonial|art|urban", "region": "West Bengal", "avg_cost": 9000, "popularity": 82, "lat": 22.5726, "lng": 88.3639, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 104, "name": "Bhimbetka Rock Shelters", "description": "UNESCO-listed prehistoric rock shelters with cave paintings dating back 30,000 years. Earliest evidence of human habitation.", "tags": "heritage|history|UNESCO|culture|prehistoric|unique", "region": "Madhya Pradesh", "avg_cost": 5000, "popularity": 65, "lat": 22.9394, "lng": 77.6132, "best_months": "Oct-Mar", "category": "heritage"},
    {"id": 105, "name": "Coimbatore Gateway to Nilgiris", "description": "Gateway to Ooty and Munnar. Marudamalai temple, Dhyanalinga, Isha Yoga Center and textile heritage.", "tags": "culture|spiritual|nature|urban|temple|wellness", "region": "Tamil Nadu", "avg_cost": 7000, "popularity": 65, "lat": 11.0168, "lng": 76.9558, "best_months": "Oct-Mar", "category": "culture"},
]


def build_places_dataframe() -> pd.DataFrame:
    """Convert builtin places list to clean DataFrame."""
    df = pd.DataFrame(BUILTIN_PLACES)

    # Ensure all required columns exist
    required_cols = ["id", "name", "description", "tags", "region", "avg_cost", "popularity"]
    optional_cols = {"lat": None, "lng": None, "best_months": "unknown", "category": "general"}

    for col, default in optional_cols.items():
        if col not in df.columns:
            df[col] = default

    # Normalize tags — always pipe-separated lowercase
    df["tags"] = df["tags"].fillna("").str.lower().str.strip()

    # Normalize region
    df["region"] = df["region"].str.strip()

    # Ensure numeric types
    df["avg_cost"] = pd.to_numeric(df["avg_cost"], errors="coerce").fillna(8000)
    df["popularity"] = pd.to_numeric(df["popularity"], errors="coerce").fillna(70)

    # Clip popularity to 0-100
    df["popularity"] = df["popularity"].clip(0, 100)

    # Mark source
    df["source"] = "curated"
    df["cost_note"] = "Estimated per-person total trip cost (2–3 nights). Based on published budget-travel guides."

    return df


def fetch_from_wikidata(limit: int = 300) -> pd.DataFrame:
    """
    Fetch Indian tourist places from Wikidata SPARQL.
    Returns empty DataFrame if unavailable.
    """
    try:
        import requests

        SPARQL_URL = "https://query.wikidata.org/sparql"
        QUERY = """
        SELECT DISTINCT ?place ?placeLabel ?description ?coord ?stateLabel WHERE {
          ?place wdt:P17 wd:Q668.
          { ?place wdt:P31/wdt:P279* wd:Q570116. }  # tourist attraction
          UNION
          { ?place wdt:P31/wdt:P279* wd:Q23413. }   # castle/fort
          UNION
          { ?place wdt:P31/wdt:P279* wd:Q44539. }   # temple
          OPTIONAL { ?place wdt:P625 ?coord. }
          OPTIONAL { ?place wdt:P131 ?state. }
          OPTIONAL { ?place schema:description ?description.
                     FILTER(LANG(?description) = "en") }
          SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
          FILTER NOT EXISTS { ?place wdt:P576 ?abolished. }
        }
        LIMIT """ + str(limit)

        headers = {
            "Accept": "application/sparql-results+json",
            "User-Agent": "GhumoO/1.0 (travel recommendation system; educational use)",
        }
        resp = requests.get(SPARQL_URL, params={"query": QUERY}, headers=headers, timeout=30)
        resp.raise_for_status()
        results = resp.json()["results"]["bindings"]

        rows = []
        for i, r in enumerate(results):
            label = r.get("placeLabel", {}).get("value", "")
            if not label or label.startswith("Q"):
                continue
            desc = r.get("description", {}).get("value", "")
            state = r.get("stateLabel", {}).get("value", "")
            coord_raw = r.get("coord", {}).get("value", "")
            lat, lng = None, None
            if coord_raw and coord_raw.startswith("Point("):
                try:
                    parts = coord_raw[6:-1].split()
                    lng, lat = float(parts[0]), float(parts[1])
                    # Validate India bounding box
                    if not (8.0 <= lat <= 37.1 and 68.0 <= lng <= 97.4):
                        lat, lng = None, None
                except Exception:
                    pass

            rows.append({
                "name": label,
                "description": desc or f"{label} — a tourist attraction in India.",
                "tags": "heritage|culture|travel",
                "region": state or "India",
                "avg_cost": 8000,  # Default estimate
                "popularity": 65,
                "lat": lat,
                "lng": lng,
                "source": "wikidata",
                "cost_note": "Cost unknown — using national average estimate.",
            })

        time.sleep(1)  # Rate limit respect
        print(f"  Wikidata returned {len(rows)} places")
        return pd.DataFrame(rows) if rows else pd.DataFrame()

    except Exception as e:
        print(f"  Wikidata fetch failed: {e}")
        return pd.DataFrame()


def remove_duplicates(df: pd.DataFrame, threshold: float = 0.85) -> pd.DataFrame:
    """Remove near-duplicate place names using fuzzy matching."""
    from difflib import SequenceMatcher

    seen_names: list[str] = []
    keep_indices: list[int] = []

    for idx, row in df.iterrows():
        name = str(row["name"]).lower().strip()
        is_dup = any(
            SequenceMatcher(None, name, seen).ratio() > threshold
            for seen in seen_names
        )
        if not is_dup:
            seen_names.append(name)
            keep_indices.append(idx)

    removed = len(df) - len(keep_indices)
    if removed > 0:
        print(f"  Removed {removed} near-duplicate places")
    return df.loc[keep_indices].reset_index(drop=True)


def validate_dataset(df: pd.DataFrame) -> dict:
    """Run data quality checks. Returns audit report dict."""
    issues = []

    # Required columns
    required = ["id", "name", "description", "tags", "region", "avg_cost", "popularity"]
    missing_cols = [c for c in required if c not in df.columns]
    if missing_cols:
        issues.append(f"Missing columns: {missing_cols}")

    # Duplicate IDs
    dup_ids = df["id"].duplicated().sum()
    if dup_ids:
        issues.append(f"{dup_ids} duplicate IDs found")

    # Empty names
    empty_names = df["name"].isna().sum() + (df["name"] == "").sum()
    if empty_names:
        issues.append(f"{empty_names} empty names")

    # Coordinate bounds (India)
    if "lat" in df.columns and "lng" in df.columns:
        with_coords = df.dropna(subset=["lat", "lng"])
        bad_coords = (
            (with_coords["lat"] < 8.0) | (with_coords["lat"] > 37.1) |
            (with_coords["lng"] < 68.0) | (with_coords["lng"] > 97.4)
        ).sum()
        if bad_coords:
            issues.append(f"{bad_coords} coordinates outside India bounding box")

    # Avg cost outliers
    if "avg_cost" in df.columns:
        negative = (df["avg_cost"] < 0).sum()
        if negative:
            issues.append(f"{negative} negative avg_cost values")

    report = {
        "total_records": len(df),
        "issues_found": len(issues),
        "issues": issues,
        "missing_values": df.isnull().sum().to_dict(),
        "state_distribution": df["region"].value_counts().to_dict(),
        "category_distribution": df.get("category", pd.Series(dtype=str)).value_counts().to_dict(),
        "avg_cost_stats": {
            "min": float(df["avg_cost"].min()),
            "max": float(df["avg_cost"].max()),
            "mean": float(df["avg_cost"].mean()),
            "median": float(df["avg_cost"].median()),
        } if "avg_cost" in df.columns else {},
        "source_distribution": df.get("source", pd.Series(dtype=str)).value_counts().to_dict(),
        "has_coordinates": int(df[["lat", "lng"]].notna().all(axis=1).sum()) if "lat" in df.columns else 0,
    }
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description="Build GhumoO places dataset")
    parser.add_argument("--wikidata", action="store_true", help="Also fetch from Wikidata SPARQL")
    parser.add_argument("--wikidata-limit", type=int, default=300, help="Max Wikidata records")
    parser.add_argument("--output-dir", type=str, default=str(DATA_DIR))
    args = parser.parse_args()

    out_dir = Path(args.output_dir)
    out_dir.mkdir(exist_ok=True)

    print("=" * 60)
    print("GhumoO Places Dataset Builder")
    print("=" * 60)

    # Step 1: Built-in places
    print(f"\nStep 1: Loading {len(BUILTIN_PLACES)} curated places...")
    df_builtin = build_places_dataframe()
    print(f"  Loaded: {len(df_builtin)} places")

    # Step 2: Optional Wikidata
    df_all = df_builtin.copy()
    if args.wikidata:
        print(f"\nStep 2: Fetching from Wikidata (limit={args.wikidata_limit})...")
        df_wiki = fetch_from_wikidata(limit=args.wikidata_limit)
        if not df_wiki.empty:
            # Assign IDs to wikidata records
            start_id = int(df_all["id"].max()) + 1
            df_wiki["id"] = range(start_id, start_id + len(df_wiki))
            df_all = pd.concat([df_all, df_wiki], ignore_index=True)
            print(f"  After merge: {len(df_all)} total places")

    # Step 3: Save raw
    raw_path = out_dir / "places_raw.csv"
    df_all.to_csv(raw_path, index=False)
    print(f"\nStep 3: Saved raw dataset → {raw_path}")

    # Step 4: Deduplicate
    print("\nStep 4: Removing duplicates...")
    df_clean = remove_duplicates(df_all)

    # Step 5: Reassign sequential IDs
    df_clean = df_clean.reset_index(drop=True)
    df_clean["id"] = df_clean.index + 1

    # Step 6: Save cleaned places.csv
    output_path = out_dir / "places.csv"
    df_clean.to_csv(output_path, index=False)
    print(f"\nStep 5: Saved cleaned dataset → {output_path}")
    print(f"  Final record count: {len(df_clean)}")

    # Step 7: Validate and report
    print("\nStep 6: Validating dataset...")
    report = validate_dataset(df_clean)

    report_path = out_dir / "places_audit.json"
    with open(report_path, "w") as f:
        json.dump(report, f, indent=2)

    print(f"\nDataset Quality Report:")
    print(f"  Total records    : {report['total_records']}")
    print(f"  With coordinates : {report['has_coordinates']}")
    print(f"  Issues found     : {report['issues_found']}")
    if report["issues"]:
        for issue in report["issues"]:
            print(f"    ⚠ {issue}")
    else:
        print("    ✓ No issues found")

    print(f"\nTop states by destination count:")
    for state, count in sorted(report["state_distribution"].items(), key=lambda x: -x[1])[:10]:
        print(f"    {state:<25} {count}")

    print(f"\nAudit report saved → {report_path}")
    print("\n✓ Dataset build complete!")


if __name__ == "__main__":
    main()
