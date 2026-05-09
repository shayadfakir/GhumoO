# GhumoO — MERN Stack Travel Planner

GhumoO is now structured as a simple MERN setup:
- `ghumo/` → React + Vite frontend
- `server/` → Node + Express + MongoDB backend

The backend keeps the API routes used by the frontend:
`/login`, `/register`, `/catalog`, `/recommend`, `/recommend-hotels`, `/preferences`, `/photos`, `/photos/me`.

## Project Structure

```text
SIH-MF/
├── ghumo/                 # React + Vite + TypeScript frontend
├── server/                # Node + Express + MongoDB backend
├── ghumoo-logo.png
└── README.md
```

## Local Run

### 1) Backend (server)

```bash
cd server
npm install
copy .env.example .env
npm run dev
```

Backend runs at `http://127.0.0.1:8000`.

Default demo login:
- username: `admin`
- password: `admin123`

Requirements:
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017/ghumoo`) or update `MONGO_URI` in `.env`

### 2) Frontend (ghumo)

```bash
cd ghumo
npm install
copy .env.example .env.local
npm run dev
```

## Data Pipeline (Wikidata)

Build a large India travel catalog from Wikidata SPARQL:

```bash
cd server
npm run script:build-catalog -- --out server/src/data/catalog.generated.json
```

To also load results into MongoDB:

```bash
npm run script:build-catalog -- --mongo
```

Pipeline behavior:
- Collect: tourist attractions/monuments/temples/museums/parks/beaches in India
- Normalize to app schema (`id`, `name`, `description`, `tags`, `popularity`, `avgCostPerPerson`, `durationDays`)
- Auto-tag via keyword rules
- Quality filter for duplicates and weak descriptions

## Recommendation Logic

Backend recommendation is simple and explainable:
- place ranking: TF-IDF text relevance + budget fit + popularity + history bonus
- hotel ranking: amenity/style match + budget fit + rating + history bonus

## Build Checks

```bash
cd server && npm run build
cd ghumo && npm run build
```

## Notes

- Do not commit secrets (`.env`, `.env.local`).
- Uploaded images are stored under `server/uploads/photos`.