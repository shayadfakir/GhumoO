"""
Fix ONLY places in places_catalog.json that don't yet have a verified
name-matched Wikimedia Commons photo (`(` in image_source).
Uses Wikipedia REST API + Wikipedia Search API + Commons API with polite 0.25s delay.
"""
import json
import re
import time
import urllib.parse
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "server" / "src" / "data" / "places_catalog.json"

from enrich_catalog_wikimedia import resolve_wiki_title, fetch_wiki_summary, HEADERS

def fetch_commons_photo(query: str) -> str | None:
    try:
        r = requests.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "generator": "search",
                "gsrsearch": f"{query} India",
                "gsrnamespace": 6,
                "gsrlimit": 5,
                "prop": "imageinfo",
                "iiprop": "url|mime|size",
                "iiurlwidth": 960,
                "format": "json",
            },
            headers=HEADERS,
            timeout=10,
        )
        if r.status_code != 200:
            return None
        pages = r.json().get("query", {}).get("pages", {})
        for p in pages.values():
            info = (p.get("imageinfo") or [{}])[0]
            mime = info.get("mime", "")
            width = info.get("width", 0)
            url = info.get("thumburl") or info.get("url")
            if url and mime in ("image/jpeg", "image/png", "image/webp") and width >= 500:
                if not any(bad in url.lower() for bad in ["map", "logo", "flag", "coat_of_arms", "diagram", "svg", "locator"]):
                    return url
    except Exception:
        pass
    return None

def main():
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        places = json.load(f)

    targets = [p for p in places if "(" not in p.get("image_source", "")]
    print(f"Remaining targets to fix cleanly: {len(targets)}")

    fixed = 0
    for p in targets:
        title = resolve_wiki_title(p)
        data = fetch_wiki_summary(title)
        img = None
        if data:
            thumb = data.get("thumbnail", {}).get("source", "")
            orig = data.get("originalimage", {}).get("source", "")
            cand = thumb or orig
            if cand and ".svg" not in cand.lower():
                img = re.sub(r"/\d+px-", "/960px-", cand) if thumb else cand
                extract = (data.get("extract") or "").strip()
                if extract:
                    p["history_summary"] = extract
                if data.get("content_urls", {}).get("desktop", {}).get("page"):
                    p["wikipedia_url"] = data["content_urls"]["desktop"]["page"]

        if not img:
            img = fetch_commons_photo(title) or fetch_commons_photo(p["name"])

        if img:
            p["image"] = img
            p["image_source"] = f"Wikimedia Commons ({title})"
            fixed += 1
        else:
            print("  STILL MISSING:", p["id"], p["name"], "title:", title)
        time.sleep(0.25)

    with open(CATALOG_PATH, "w", encoding="utf-8") as f:
        json.dump(places, f, indent=2, ensure_ascii=False)
    print(f"Targeted fix complete: {fixed}/{len(targets)} updated!")

if __name__ == "__main__":
    main()
