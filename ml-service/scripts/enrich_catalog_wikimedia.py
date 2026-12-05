"""
Re-fetch authentic high-resolution landmark photographs and historical extracts
from the Wikipedia REST API & Wikimedia Commons using exact place NAME matching
(never hardcoded numeric IDs!) for all 103 places in places_catalog.json.
"""
import json
import re
import time
import urllib.parse
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "server" / "src" / "data" / "places_catalog.json"

KEYWORD_TO_WIKI = [
    ("jaipur", "Jaipur"),
    ("jaisalmer", "Jaisalmer Fort"),
    ("jodhpur", "Mehrangarh"),
    ("udaipur", "Lake Pichola"),
    ("pushkar", "Pushkar Lake"),
    ("ranthambore", "Ranthambore National Park"),
    ("chittorgarh", "Chittor Fort"),
    ("mount abu", "Mount Abu"),
    ("shimla", "Shimla"),
    ("manali", "Manali, Himachal Pradesh"),
    ("kasol", "Kasol"),
    ("spiti", "Spiti Valley"),
    ("dharamshala", "McLeod Ganj"),
    ("mcleod", "McLeod Ganj"),
    ("dalhousie", "Dalhousie, India"),
    ("khajjiar", "Khajjiar"),
    ("rishikesh", "Rishikesh"),
    ("haridwar", "Har Ki Pauri"),
    ("mussoorie", "Mussoorie"),
    ("nainital", "Nainital Lake"),
    ("auli", "Auli, India"),
    ("valley of flowers", "Valley of Flowers National Park"),
    ("kedarnath", "Kedarnath Temple"),
    ("alleppey", "Kerala backwaters"),
    ("backwaters", "Kerala backwaters"),
    ("munnar", "Munnar"),
    ("wayanad", "Wayanad district"),
    ("kovalam", "Kovalam"),
    ("thekkady", "Periyar National Park"),
    ("periyar", "Periyar National Park"),
    ("kochi", "Fort Kochi"),
    ("varkala", "Varkala Beach"),
    ("pangong", "Pangong Tso"),
    ("nubra", "Nubra Valley"),
    ("leh", "Leh"),
    ("ladakh", "Leh"),
    ("north goa", "Calangute"),
    ("south goa", "Palolem Beach"),
    ("palolem", "Palolem Beach"),
    ("dudhsagar", "Dudhsagar Falls"),
    ("jim corbett", "Jim Corbett National Park"),
    ("corbett", "Jim Corbett National Park"),
    ("taj mahal", "Taj Mahal"),
    ("agra", "Taj Mahal"),
    ("varanasi", "Varanasi"),
    ("hampi", "Hampi"),
    ("mysore", "Mysore Palace"),
    ("coorg", "Kodagu district"),
    ("gokarna", "Gokarna, Karnataka"),
    ("amritsar", "Golden Temple"),
    ("golden temple", "Golden Temple"),
    ("darjeeling", "Darjeeling"),
    ("shillong", "Shillong"),
    ("cherrapunji", "Cherrapunji"),
    ("havelock", "Havelock Island"),
    ("cellular", "Cellular Jail"),
    ("madurai", "Meenakshi Temple"),
    ("ooty", "Ooty"),
    ("kodaikanal", "Kodaikanal"),
    ("pondicherry", "Puducherry"),
    ("mahabalipuram", "Group of Monuments at Mahabalipuram"),
    ("rameswaram", "Rameswaram"),
    ("mumbai", "Gateway of India"),
    ("lonavala", "Lonavala"),
    ("ajanta", "Ajanta Caves"),
    ("ellora", "Ellora Caves"),
    ("mahabaleshwar", "Mahabaleshwar"),
    ("shirdi", "Shirdi"),
    ("gangtok", "Gangtok"),
    ("pelling", "Pelling"),
    ("tawang", "Tawang Monastery"),
    ("ziro", "Ziro, India"),
    ("kaziranga", "Kaziranga National Park"),
    ("majuli", "Majuli"),
    ("puri", "Jagannath Temple, Puri"),
    ("konark", "Konark Sun Temple"),
    ("chilika", "Chilika Lake"),
    ("rann of kutch", "Rann of Kutch"),
    ("gir", "Gir Forest National Park"),
    ("somnath", "Somnath temple"),
    ("dwarka", "Dwarka"),
    ("khajuraho", "Khajuraho Group of Monuments"),
    ("bandhavgarh", "Bandhavgarh National Park"),
    ("pachmarhi", "Pachmarhi"),
    ("orchha", "Orchha"),
    ("kolkata", "Victoria Memorial, Kolkata"),
    ("sundarbans", "Sundarbans"),
    ("hyderabad", "Charminar"),
    ("charminar", "Charminar"),
    ("tirupati", "Venkateswara Temple, Tirumala"),
    ("diu", "Diu, India"),
    ("alwar", "Bhangarh Fort"),
    ("bikaner", "Junagarh Fort"),
    ("chopta", "Chopta"),
    ("badrinath", "Badrinath Temple"),
    ("kausani", "Kausani"),
    ("lansdowne", "Lansdowne, India"),
    ("vrindavan", "Vrindavan"),
    ("lucknow", "Bara Imambara"),
    ("kalimpong", "Kalimpong"),
    ("jog falls", "Jog Falls"),
    ("chikmagalur", "Chikmagalur"),
    ("kabini", "Nagarhole National Park"),
    ("neil island", "Neil Island"),
    ("agatti", "Agatti Island"),
    ("bhimbetka", "Bhimbetka rock shelters"),
    ("nashik", "Nashik"),
    ("aurangabad", "Bibi Ka Maqbara"),
    ("visakhapatnam", "Visakhapatnam"),
    ("araku", "Araku Valley"),
    ("lepakshi", "Lepakshi"),
    ("coimbatore", "Adiyogi Shiva statue"),
    ("chandigarh", "Chandigarh"),
    ("chand baori", "Chand Baori"),
]

HEADERS = {
    "User-Agent": "GhumoOTravelPlatform/2.1 (Educational India Travel Guide Project)"
}

def fetch_wiki_summary(title: str) -> dict | None:
    url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title)}"
    try:
        r = requests.get(url, headers=HEADERS, timeout=10)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return None

def resolve_wiki_title(place: dict) -> str:
    hay = f"{place.get('name', '')} {place.get('destination', '')}".lower()
    for kw, title in KEYWORD_TO_WIKI:
        if kw in hay:
            return title
    return place.get("destination") or place["name"]

def main():
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        places = json.load(f)

    updated = 0
    for idx, p in enumerate(places):
        title = resolve_wiki_title(p)
        data = fetch_wiki_summary(title)
        if not data or (not data.get("originalimage") and not data.get("thumbnail")):
            try:
                sr = requests.get(
                    "https://en.wikipedia.org/w/api.php",
                    params={"action": "query", "list": "search", "srsearch": f"{p['name']} {p.get('region','')} India", "format": "json", "srlimit": 1},
                    headers=HEADERS,
                    timeout=8,
                ).json()
                hits = sr.get("query", {}).get("search", [])
                if hits:
                    data = fetch_wiki_summary(hits[0]["title"])
            except Exception:
                pass

        if data:
            img = None
            if data.get("thumbnail", {}).get("source"):
                thumb = data["thumbnail"]["source"]
                if not ".svg" in thumb.lower():
                    img = re.sub(r"/\d+px-", "/960px-", thumb)
            elif data.get("originalimage", {}).get("source"):
                orig = data["originalimage"]["source"]
                if not ".svg" in orig.lower():
                    img = orig

            if img:
                p["image"] = img
                p["image_source"] = f"Wikimedia Commons ({title})"
                updated += 1

            extract = (data.get("extract") or "").strip()
            if extract:
                p["history_summary"] = extract
            if data.get("content_urls", {}).get("desktop", {}).get("page"):
                p["wikipedia_url"] = data["content_urls"]["desktop"]["page"]

        time.sleep(0.06)

    with open(CATALOG_PATH, "w", encoding="utf-8") as f:
        json.dump(places, f, indent=2, ensure_ascii=False)
    print(f"Name-matched update complete: {updated}/{len(places)} authentic landmark photos & history extracts!")

if __name__ == "__main__":
    main()
