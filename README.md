# GhumoO — Your Ultimate Travel Companion

A modern travel planning application with AI-powered recommendations, budget calculators, and trip management tools.

## Project Structure

```
SIH-MF/
├── frontend/                 # React + Vite + TypeScript UI
│   ├── src/                  # Frontend source code
│   ├── backend/              # FastAPI backend API
│   ├── public/               # Static assets
│   └── package.json          # Frontend dependencies
├── ghumoo-logo.png           # Application logo
├── .env                      # Environment variables
└── README.md                 # This file
```

## Features

- 🌍 **Trip Planning** - Plan your perfect itinerary
- 💰 **Budget Calculator** - Calculate travel expenses
- 🎯 **AI Recommendations** - Get personalized destination suggestions
- 📍 **Destination Discovery** - Explore new places
- 👤 **User Profiles** - Manage your travel preferences
- 📱 **Responsive Design** - Works on all devices

## Quick Start (Local)

### Prerequisites

- Node.js (v18 or higher)
- Python (v3.8 or higher)
- npm or yarn

### 1. Backend Setup

```bash
cd frontend/backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env          # Configure your environment
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

Demo login: **admin** / **admin123**

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:5173` (or the port Vite displays).

## Technology Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **React Router** - Navigation
- **Framer Motion** - Animations

### Backend
- **FastAPI** - API framework
- **Python** - Backend language
- **JWT** - Authentication
- **Machine Learning** - Recommendation engine

## Environment Variables

Copy the `.env.example` file to `.env` and configure:

```env
# Frontend
VITE_API_URL=http://localhost:8000
VITE_APP_NAME=GhumoO

# Backend
JWT_SECRET=your_secret_key_here
DATABASE_URL=sqlite:///./ghumoo.db
```

## ML note

Destination ranking uses **TF‑IDF + cosine similarity** between your mood text and each place’s text profile, blended with budget fit, popularity, and optional history tags. See `frontend/backend/ml_model.py` for the complete scoring algorithm.

## GitHub

After `git init` / remote add, push your branch as usual. Do **not** commit `.env`, `.env.local`, `uploads/`, or `node_modules/` (see `.gitignore`).
