# GhumoO Frontend

React + Vite + TypeScript + Tailwind + shadcn/ui frontend for the GhumoO travel planning app.

## Stack

- **Framework**: React 18 + Vite 5
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Animations**: Framer Motion
- **State**: Custom Context (AppContext) + TanStack React Query
- **Routing**: React Router v6
- **Icons**: Font Awesome + Lucide

## Local Development

### Prerequisites
- Node.js 18+
- Backend server running on `http://localhost:8000`

### Setup

```bash
# Install dependencies
npm install

# Create env file
cp .env.example .env
# Edit .env and set VITE_API_URL to your backend URL

# Start dev server
npm run dev
```

The app runs on `http://localhost:8080` by default.

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend Express API URL | `http://localhost:8000` (local) / `https://your-server.onrender.com` (prod) |

## Build

```bash
npm run build
```

Built output goes to `dist/`. The `vercel.json` in this folder configures Vercel to serve `index.html` for all routes (SPA rewrite).

## Deployment

Deployed on **Vercel**. Every push to `main-branch` triggers a new deployment automatically.

Make sure these environment variables are set in the Vercel project settings:
- `VITE_API_URL` → your Render backend URL

## Project Structure

```
src/
├── components/     # Reusable UI components
│   └── ui/         # shadcn/ui components
├── context/        # AppContext (global state + auth)
├── hooks/          # Custom React hooks
├── lib/            # API client (api.ts) + utilities
└── pages/          # Route-level page components
```
