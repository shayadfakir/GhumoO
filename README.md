# GhumoO (SIH) — Travel companion

Monorepo layout:

- **`FRONT/`** — React + Vite + TypeScript UI (trip planner, recommendations, budget tools).
- **`FRONT/backend/ghumoo-backend/`** — FastAPI API with JWT login and ML-style recommendations.

## Quick start (local)

### 1. Backend

```bash
cd FRONT/backend/ghumoo-backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env          # set JWT_SECRET for anything beyond local demo
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

Demo login: **admin** / **admin123**.

### 2. Frontend

```bash
cd FRONT
npm install
copy .env.example .env.local    # optional; VITE_API_URL points at backend
npm run dev
```

Open the URL Vite prints (default port **8080**). The API allows that origin via CORS.

## ML note

Destination ranking uses **TF‑IDF + cosine similarity** between your mood text and each place’s text profile, blended with budget fit, popularity, and optional history tags. See `FRONT/backend/ghumoo-backend/ml_model.py` for the straightforward scoring breakdown.

## GitHub

After `git init` / remote add, push your branch as usual. Do **not** commit `.env`, `.env.local`, `uploads/`, or `node_modules/` (see `.gitignore`).
