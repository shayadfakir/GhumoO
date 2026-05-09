# GhumoO — Your Ultimate Travel Companion

A modern travel planning application with AI-powered recommendations, budget calculators, and trip management tools.

## Project Structure

```
SIH-MF/
├── ghumo/                    # React + Vite + TypeScript Frontend
│   ├── src/                  # Frontend source code
│   ├── public/               # Static assets
│   └── package.json          # Frontend dependencies
├── backend/                  # FastAPI Backend API
│   ├── app.py               # Main application
│   ├── auth.py              # Authentication
│   └── data/                # Database files
├── ml-model/                 # Machine Learning Recommendation Engine
│   ├── ml_model.py          # ML algorithms
│   └── README.md            # ML documentation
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
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env          # Configure your environment
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

Demo login: **admin** / **admin123**

### 2. Frontend Setup

```bash
cd ghumo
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

## ML Recommendation Engine

The destination ranking system uses **TF‑IDF + cosine similarity** between user preferences and destination profiles, combined with:
- Budget fit analysis
- Popularity scoring
- Historical preference matching
- Seasonal recommendations

See `ml-model/ml_model.py` for the complete scoring algorithm.

## Deployment

### Development
```bash
# Frontend
cd ghumo && npm run dev

# Backend
cd backend && uvicorn app:app --reload
```

### Production
```bash
# Build frontend
cd ghumo && npm run build

# Run backend with production settings
cd backend && uvicorn app:app --host 0.0.0.0 --port 8000
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is part of SIH 2025 (Smart India Hackathon).

## GitHub Setup

After cloning, set up your remote and push:
```bash
git init
git remote add origin https://github.com/your-username/SIH-2025.git
git add .
git commit -m "Initial commit: GhumoO Travel App"
git push -u origin main
```

**Important**: Do not commit `.env`, `.env.local`, `uploads/`, or `node_modules/` (see `.gitignore`).