# Ghumoo Backend (FastAPI)

Production-like recommendation API for a travel app (demo-ready).

## Features

- JWT-based login (demo user: `admin` / `admin123`)
- Catalog endpoint serving destinations from `data/catalog.json`
- Protected recommendations endpoint using a lightweight heuristic model
- Feedback endpoint storing entries in memory (demo)
- CORS enabled for `http://localhost:3000`
- Minimal HTML demo at `GET /login-page` rendering `templates/login.html`

## Requirements

- Python 3.11+
- pip

## Setup (Local)

```bash
# 1) Navigate to the backend folder
cd ghumoo-backend

# 2) (Optional but recommended) Create a virtual environment
python -m venv .venv
# Windows:
. .venv/Scripts/activate
# macOS/Linux:
# source .venv/bin/activate

# 3) Install dependencies
pip install -r requirements.txt

# 4) Create .env from example (or set your own values)
copy .env.example .env  # on Windows
# cp .env.example .env  # on macOS/Linux

# 5) Run the server
uvicorn app:app --reload --port 8000
```

Open API docs at: http://localhost:8000/docs

Open demo page in a browser: http://localhost:8000/login-page

## Running with Docker

```bash
# Build
docker build -t ghumoo-backend:latest .

# Run
docker run --name ghumoo-backend -p 8000:8000 --env-file .env.example ghumoo-backend:latest
```

Or use docker-compose:

```bash
docker-compose up --build
```

## Tests

```bash
pytest -q
```

## Sample curl commands

```bash
# Login
curl -s -X POST http://localhost:8000/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"admin\",\"password\":\"admin123\"}"

# Fetch catalog
curl -s http://localhost:8000/catalog | jq .

# Use recommend (replace TOKEN with access_token from login)
curl -s "http://localhost:8000/recommend?budget=4000&mood=spiritual" \
  -H "Authorization: Bearer TOKEN" | jq .
```
