import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, status, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from auth import create_token, verify_token
from config import get_settings
from ml_model import recommend_places, recommend_hotels

# ------------------------------------------------------------------------------
# App Initialization and Configuration
# ------------------------------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
STATIC_DIR = BASE_DIR / "static"
UPLOADS_DIR = BASE_DIR / "uploads"
PHOTOS_DIR = UPLOADS_DIR / "photos"
TEMPLATES_DIR = BASE_DIR / "templates"

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Production-like recommendation API for a travel app (demo-ready).",
)

# CORS — supports Vite dev server on 8080 (see FRONT/vite.config.ts) and common defaults.
_default_origins = (
    "http://localhost:8080,http://127.0.0.1:8080,"
    "http://localhost:5173,http://127.0.0.1:5173,"
    "http://localhost:3000,http://127.0.0.1:3000,"
    "http://localhost:3001,http://127.0.0.1:3001"
)
_cors_raw = os.getenv("CORS_ORIGINS", _default_origins)
_cors_origins = [o.strip() for o in _cors_raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
# Uploads mount (created if missing)
PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# ------------------------------------------------------------------------------
# Demo Data and State
# ------------------------------------------------------------------------------

# Demo user (in-memory)
DEMO_USERS = {
    "admin": {
        "username": "admin",
        "password": "admin123",  # For demo only. Do NOT store plaintext in real apps.
        "role": "admin",
    }
}

# In-memory feedback store (for demo only)
FEEDBACK_STORE: List[Dict[str, Any]] = []

# In-memory user preferences (demo only)
# structure: { username: {"history_tags": List[str], "hotel_style": str} }
USER_PREFERENCES: Dict[str, Dict[str, Any]] = {}

# In-memory photo store (demo only)
# structure: [{id, username, url, caption, location, hashtags, submit_to_ig, consent, status, created_at}]
PHOTO_STORE: List[Dict[str, Any]] = []

# Load catalog once at startup
CATALOG_PATH = DATA_DIR / "catalog.json"
if not CATALOG_PATH.exists():
    raise RuntimeError(f"Catalog file missing at: {CATALOG_PATH}")

def _to_int(val: Any, default: int = 0) -> int:
    try:
        return int(val)
    except Exception:
        return default


def normalize_catalog_item(item: Dict[str, Any]) -> Dict[str, Any]:
    """
    Normalize heterogeneous catalog entries to a unified schema that the
    API and ML module expect:
      - id: int
      - name: str (fallback to destination/title)
      - budget: int (fallback to avgCostPerPerson)
      - avg_time_mins: int (fallback to durationDays * 480)
      - tags: List[str]
      - popularity: int
      - description: str

    All other fields are preserved as-is.
    """
    normalized = dict(item)  # preserve all original fields

    # id
    normalized["id"] = _to_int(item.get("id", 0), 0)

    # name
    name = item.get("name") or item.get("destination") or item.get("title") or "Unknown"
    normalized["name"] = str(name)

    # budget
    budget = item.get("budget")
    if budget is None:
        budget = item.get("avgCostPerPerson", 0)
    normalized["budget"] = _to_int(budget, 0)

    # avg_time_mins
    avg_time_mins = item.get("avg_time_mins")
    if avg_time_mins is None:
        days = item.get("durationDays")
        if days is None:
            avg_time_mins = 240  # sensible default: 4 hours
        else:
            avg_time_mins = _to_int(days, 1) * 480  # 8h per day
    normalized["avg_time_mins"] = _to_int(avg_time_mins, 240)

    # tags
    normalized["tags"] = list(item.get("tags", []))

    # popularity
    normalized["popularity"] = _to_int(item.get("popularity", 0), 0)

    # description
    normalized["description"] = str(item.get("description", ""))

    return normalized


def _sanitize_json_text(text: str) -> str:
    """
    Best-effort sanitizer for human-edited JSON files:
    - Remove // comments per line
    - Replace instances of "][" with "," to join arrays
    - Strip control characters (except \n and \t)
    - Remove trailing commas before } or ]
    """
    # 1) Remove // comments, but preserve '//' inside quoted strings (e.g., URLs)
    lines = []
    for raw_line in text.splitlines():
        in_str = False
        esc = False
        quote = ''
        i = 0
        cut_at = len(raw_line)
        while i < len(raw_line):
            ch = raw_line[i]
            if in_str:
                if esc:
                    esc = False
                else:
                    if ch == '\\':
                        esc = True
                    elif ch == quote:
                        in_str = False
                        quote = ''
            else:
                if ch in ('"', "'"):
                    in_str = True
                    quote = ch
                elif ch == '/' and i + 1 < len(raw_line) and raw_line[i + 1] == '/':
                    cut_at = i
                    break
            i += 1
        lines.append(raw_line[:cut_at])
    cleaned = "\n".join(lines)

    # 2) Join arrays glued together
    cleaned = cleaned.replace("][", ",")

    # 3) Remove control chars globally (keep tab/newline)
    cleaned = "".join(ch for ch in cleaned if (ord(ch) >= 32 or ch in "\n\t"))

    # 3b) Escape raw newlines/tabs appearing inside quoted strings
    out = []
    in_str = False
    esc = False
    quote = ''
    for ch in cleaned:
        if in_str:
            if esc:
                out.append(ch)
                esc = False
            else:
                if ch == '\\':
                    out.append(ch)
                    esc = True
                elif ch == quote:
                    out.append(ch)
                    in_str = False
                    quote = ''
                elif ch == '\n':
                    out.append('\\n')
                elif ch == '\t':
                    out.append('\\t')
                else:
                    out.append(ch)
        else:
            if ch in ('"', "'"):
                out.append(ch)
                in_str = True
                quote = ch
            else:
                out.append(ch)
    cleaned = ''.join(out)

    # 4) Remove trailing commas before closing braces/brackets
    import re
    cleaned = re.sub(r",\s*([}\]])", r"\1", cleaned)

    return cleaned


with open(CATALOG_PATH, "r", encoding="utf-8") as f:
    text = f.read()
    cleaned = _sanitize_json_text(text)
    try:
        raw = json.loads(cleaned)
        if not isinstance(raw, list):
            raise RuntimeError("catalog.json must be a JSON array of destinations")
        # Flatten any nested arrays if user accidentally wrapped a block in [ ... ]
        flat: List[Dict[str, Any]] = []
        for elem in raw:
            if isinstance(elem, list):
                for sub in elem:
                    if isinstance(sub, dict):
                        flat.append(sub)
            elif isinstance(elem, dict):
                flat.append(elem)
        CATALOG: List[Dict[str, Any]] = [normalize_catalog_item(x) for x in flat]
    except json.JSONDecodeError:
        # Fallback: extract JSON objects by brace matching and parse individually
        objs: List[Dict[str, Any]] = []
        depth = 0
        start = None
        for i, ch in enumerate(cleaned):
            if ch == '{':
                if depth == 0:
                    start = i
                depth += 1
            elif ch == '}':
                if depth > 0:
                    depth -= 1
                    if depth == 0 and start is not None:
                        candidate = cleaned[start:i+1]
                        try:
                            obj = json.loads(candidate)
                            if isinstance(obj, dict):
                                objs.append(obj)
                        except Exception:
                            # ignore malformed fragments
                            pass
                        start = None
        if not objs:
            raise
        CATALOG = [normalize_catalog_item(x) for x in objs]

# Load hotels dataset (raw passthrough)
HOTELS_PATH = DATA_DIR / "hotels.json"
HOTELS: List[Dict[str, Any]] = []
if HOTELS_PATH.exists():
    with open(HOTELS_PATH, "r", encoding="utf-8") as f:
        text_h = f.read()
        cleaned_h = _sanitize_json_text(text_h)
        raw_h = json.loads(cleaned_h)
        if isinstance(raw_h, list):
            HOTELS = raw_h

# ------------------------------------------------------------------------------
# Pydantic Schemas
# ------------------------------------------------------------------------------

class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime


class FeedbackIn(BaseModel):
    username: Optional[str] = None
    destination_id: int
    rating: int = Field(..., ge=1, le=5)
    comments: Optional[str] = Field(default=None, max_length=1000)


class FeedbackOut(BaseModel):
    id: int
    created_at: datetime
    username: Optional[str]
    destination_id: int
    rating: int
    comments: Optional[str]


class RecommendationItem(BaseModel):
    id: int
    name: str
    budget: int
    tags: List[str]
    popularity: int
    description: str
    avg_time_mins: int
    score: float
    matched_tags: List[str]


class RecommendResponse(BaseModel):
    query_budget: int
    query_mood: str
    count: int
    items: List[RecommendationItem]


class HotelItem(BaseModel):
    id: int
    name: str
    location: Optional[str] = None
    image: Optional[str] = None
    roomType: Optional[str] = None
    avgCostPerNight: Optional[int] = None
    rating: Optional[float] = None
    amenities: Optional[List[str]] = None


class RecommendHotelItem(HotelItem):
    score: float
    matched_style_amenities: Optional[List[str]] = None
    history_bonus: Optional[float] = 0.0


class RecommendHotelsResponse(BaseModel):
    query_budget: int
    query_style: Optional[str] = None
    count: int
    items: List[RecommendHotelItem]


class PreferencesIn(BaseModel):
    history_tags: Optional[List[str]] = None
    hotel_style: Optional[str] = None


class PreferencesOut(BaseModel):
    username: str
    history_tags: List[str] = []
    hotel_style: Optional[str] = None


# Photo schema for uploads/listing
class PhotoOut(BaseModel):
    id: int
    url: str
    caption: Optional[str] = None
    location: Optional[str] = None
    hashtags: Optional[List[str]] = None
    submit_to_ig: bool = False
    consent: bool = False
    status: str = "draft"  # draft|submitted|approved|published
    created_at: datetime


# ------------------------------------------------------------------------------
# Routes
# ------------------------------------------------------------------------------

@app.get("/", tags=["root"])
def root() -> Dict[str, Any]:
    return {
        "app": settings.APP_NAME,
        "message": "Welcome to Ghumoo Travel Recommendation API",
        "docs": "/docs",
        "health": "ok",
    }


@app.get("/login-page", response_class=FileResponse, tags=["ui"])
def login_page():
    return FileResponse(TEMPLATES_DIR / "login.html")


@app.get("/hotels", response_model=List[HotelItem], tags=["hotels"])
def get_hotels() -> List[HotelItem]:
    return [HotelItem(**h) for h in HOTELS]


@app.get("/preferences", response_model=PreferencesOut, tags=["preferences"])
def get_preferences(claims: Dict[str, Any] = Depends(verify_token)):
    username = str(claims.get("sub", "unknown"))
    prefs = USER_PREFERENCES.get(username, {})
    return PreferencesOut(
        username=username,
        history_tags=prefs.get("history_tags", []) or [],
        hotel_style=prefs.get("hotel_style"),
    )


# ------------------------------------------------------------------------------
# Simple Photo Upload + Listing (demo)
# ------------------------------------------------------------------------------

@app.post("/photos", response_model=PhotoOut, tags=["photos"])
async def upload_photo(
    file: UploadFile = File(...),
    caption: Optional[str] = Form(None),
    location: Optional[str] = Form(None),
    hashtags: Optional[str] = Form(None),  # comma-separated
    submit_to_ig: bool = Form(False),
    consent: bool = Form(False),
    claims: Dict[str, Any] = Depends(verify_token),
):
    if not consent:
        raise HTTPException(status_code=400, detail="Consent is required to upload")
    username = str(claims.get("sub", "unknown"))

    # Save file
    import uuid, shutil
    suffix = Path(file.filename or "").suffix or ".jpg"
    filename = f"{uuid.uuid4().hex}{suffix}"
    dest = PHOTOS_DIR / filename
    with dest.open("wb") as out:
        shutil.copyfileobj(file.file, out)

    url = f"/uploads/photos/{filename}"
    entry = {
        "id": len(PHOTO_STORE) + 1,
        "username": username,
        "url": url,
        "caption": caption,
        "location": location,
        "hashtags": [s.strip() for s in (hashtags or "").split(",") if s.strip()],
        "submit_to_ig": bool(submit_to_ig),
        "consent": bool(consent),
        "status": "submitted" if submit_to_ig else "draft",
        "created_at": datetime.utcnow(),
    }
    PHOTO_STORE.append(entry)
    return PhotoOut(
        id=entry["id"],
        url=url,
        caption=entry["caption"],
        location=entry["location"],
        hashtags=entry["hashtags"],
        submit_to_ig=entry["submit_to_ig"],
        consent=entry["consent"],
        status=entry["status"],
        created_at=entry["created_at"],
    )


@app.get("/photos/me", response_model=List[PhotoOut], tags=["photos"])
def my_photos(claims: Dict[str, Any] = Depends(verify_token)):
    username = str(claims.get("sub", "unknown"))
    results: List[PhotoOut] = []
    for p in PHOTO_STORE:
        if p.get("username") == username:
            results.append(
                PhotoOut(
                    id=p["id"],
                    url=p["url"],
                    caption=p.get("caption"),
                    location=p.get("location"),
                    hashtags=p.get("hashtags", []),
                    submit_to_ig=bool(p.get("submit_to_ig")),
                    consent=bool(p.get("consent")),
                    status=p.get("status", "draft"),
                    created_at=p.get("created_at", datetime.utcnow()),
                )
            )
    return results


@app.post("/preferences", response_model=PreferencesOut, tags=["preferences"])
def set_preferences(payload: PreferencesIn, claims: Dict[str, Any] = Depends(verify_token)):
    username = str(claims.get("sub", "unknown"))
    current = USER_PREFERENCES.get(username, {})
    if payload.history_tags is not None:
        current["history_tags"] = [str(t) for t in payload.history_tags]
    if payload.hotel_style is not None:
        current["hotel_style"] = str(payload.hotel_style)
    USER_PREFERENCES[username] = current
    return PreferencesOut(
        username=username,
        history_tags=current.get("history_tags", []) or [],
        hotel_style=current.get("hotel_style"),
    )


@app.post("/login", response_model=LoginResponse, tags=["auth"])
def login(payload: LoginRequest):
    user = DEMO_USERS.get(payload.username)
    if not user or user["password"] != payload.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    expires_delta = timedelta(minutes=settings.TOKEN_EXPIRE_MINUTES)
    now_utc = datetime.now(timezone.utc)
    expires_at = now_utc + expires_delta
    # Pass timezone-aware datetimes; PyJWT will handle conversion
    token = create_token(
        {
            "sub": payload.username,
            "role": user["role"],
            "exp": expires_at,
            "iat": now_utc,
        }
    )
    return LoginResponse(access_token=token, expires_at=expires_at)


@app.get("/catalog", tags=["catalog"])
def get_catalog() -> List[Dict[str, Any]]:
    return CATALOG


@app.get("/recommend", response_model=RecommendResponse, tags=["recommendations"])
def recommend(
    budget: int = Query(..., ge=0, description="Approximate budget in INR"),
    mood: str = Query(..., min_length=2, description="User mood or preference"),
    claims: Dict[str, Any] = Depends(verify_token),
):
    username = str(claims.get("sub", "unknown"))
    history_tags = USER_PREFERENCES.get(username, {}).get("history_tags", [])
    ranked = recommend_places(CATALOG, budget=budget, mood=mood, history_tags=history_tags)
    items = [
        RecommendationItem(
            id=item["id"],
            name=item["name"],
            budget=item["budget"],
            tags=item["tags"],
            popularity=item["popularity"],
            description=item["description"],
            avg_time_mins=item["avg_time_mins"],
            score=item["score"],
            matched_tags=item["matched_tags"],
        )
        for item in ranked
    ]
    return RecommendResponse(
        query_budget=budget,
        query_mood=mood,
        count=len(items),
        items=items,
    )


@app.get("/recommend-hotels", response_model=RecommendHotelsResponse, tags=["recommendations", "hotels"])
def recommend_hotels_endpoint(
    budget: int = Query(..., ge=0, description="Approx budget per night in INR"),
    style: Optional[str] = Query(None, description="Hotel style e.g. luxury, budget, family, premium, standard"),
    claims: Dict[str, Any] = Depends(verify_token),
):
    username = str(claims.get("sub", "unknown"))
    prefs = USER_PREFERENCES.get(username, {})
    history_tags = prefs.get("history_tags", [])
    eff_style = style or prefs.get("hotel_style")
    ranked = recommend_hotels(HOTELS, budget=budget, style=eff_style, history_tags=history_tags)
    items = [
        RecommendHotelItem(
            id=h["id"],
            name=h["name"],
            location=h.get("location"),
            image=h.get("image"),
            roomType=h.get("roomType"),
            avgCostPerNight=h.get("avgCostPerNight"),
            rating=h.get("rating"),
            amenities=h.get("amenities"),
            score=h["score"],
            matched_style_amenities=h.get("matched_style_amenities"),
            history_bonus=h.get("history_bonus", 0.0),
        )
        for h in ranked
    ]
    return RecommendHotelsResponse(
        query_budget=budget,
        query_style=eff_style,
        count=len(items),
        items=items,
    )


@app.post("/feedback", response_model=FeedbackOut, tags=["feedback"])
def feedback(payload: FeedbackIn):
    entry = {
        "id": len(FEEDBACK_STORE) + 1,
        "created_at": datetime.utcnow().isoformat(),
        "username": payload.username,
        "destination_id": payload.destination_id,
        "rating": payload.rating,
        "comments": payload.comments,
    }
    FEEDBACK_STORE.append(entry)
    # Convert created_at to datetime for response model
    return FeedbackOut(
        id=entry["id"],
        created_at=datetime.fromisoformat(entry["created_at"]),
        username=entry["username"],
        destination_id=entry["destination_id"],
        rating=entry["rating"],
        comments=entry["comments"],
    )
