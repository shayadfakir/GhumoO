# 🌐 GhumoO — Production Deployment & Operations Guide

This guide provides end-to-end instructions for deploying the GhumoO platform using a resilient, low-cost architecture:
- **Frontend**: Vercel (Free Tier)
- **Backend API**: Render (Free Web Service)
- **ML Microservice**: Render (Free Web Service) or GCP Cloud Run
- **Database**: MongoDB Atlas (M0 Free Tier Cluster)

---

## 🏗️ Deployment Architecture

```
                      ┌────────────────────────┐
                      │   Vercel Edge Network  │
                      │  (React 18 + Vite SPA) │
                      │  https://ghumoo.vercel │
                      └───────────┬────────────┘
                                  │ HTTPS
                                  ▼
                      ┌────────────────────────┐
                      │    Render Web Service   │
                      │   (Node 20 + Express)  │
                      │  https://api-ghumoo.onrender │
                      └───────┬────────┬───────┘
          Internal HTTP / VPC │        │ Mongoose TLS
                              ▼        ▼
┌───────────────────────────────┐   ┌───────────────────────────┐
│     Render Web Service        │   │    MongoDB Atlas Cluster  │
│  (Python 3.11 + FastAPI)      │   │     (M0 Free Tier 512MB)  │
│  https://ml-ghumoo.onrender   │   │  Primary + 2 Secondary    │
└───────────────────────────────┘   └───────────────────────────┘
```

---

## 1. MongoDB Atlas Setup (Free Tier M0)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create an **M0 Free Cluster** (Select AWS or GCP, region closest to your users, e.g., `ap-south-1` Mumbai or `us-east-1`).
3. Under **Database Access**:
   - Create a database user (e.g. `ghumoo_admin`).
   - Generate a secure password and save it.
4. Under **Network Access**:
   - Add IP Access List entry: `0.0.0.0/0` (Allow access from anywhere, required for dynamic cloud IPs on Vercel/Render).
5. Click **Connect** → **Drivers** (Node.js) and copy the URI:
   ```
   mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/ghumoo?retryWrites=true&w=majority
   ```

---

## 2. Deploying the Python ML Service (Render)

1. Sign in to [Render](https://render.com).
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository (`SIH-2025` or `GhumoO`).
4. Set the following settings:
   - **Name**: `ghumoo-ml`
   - **Root Directory**: `ml-service`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Plan**: `Free`
5. Add Environment Variables:
   - `PYTHON_VERSION`: `3.11.9`
6. Click **Create Web Service**.
7. Once deployed, test the health check:
   ```bash
   curl https://ghumoo-ml.onrender.com/health
   # Expected response: {"status":"ok","recommender_loaded":true,"budget_model_loaded":true,"indexed_places":103}
   ```
   *Copy your ML service URL for Step 3.*

---

## 3. Deploying the Express Backend (Render)

1. In Render, click **New +** → **Web Service**.
2. Connect your GitHub repository.
3. Set the following settings:
   - **Name**: `ghumoo-backend`
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `node dist/src/index.js`
   - **Plan**: `Free`
   - **Health Check Path**: `/health`
4. Configure Environment Variables in Render:
   | Key | Value | Description |
   |---|---|---|
   | `NODE_ENV` | `production` | Enables production security checks & error masking |
   | `PORT` | `10000` | Injected automatically by Render |
   | `MONGO_URI` | `mongodb+srv://...` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | *(Click "Generate")* | Cryptographically secure random secret (min 32 chars) |
   | `TOKEN_EXPIRE_MINUTES` | `120` | Access token lifespan |
   | `FRONTEND_URL` | `https://ghumoo.vercel.app` | Your Vercel domain (or custom domain) |
   | `CORS_ORIGINS` | `https://ghumoo.vercel.app` | Allowed CORS origins (comma-separated) |
   | `ML_SERVICE_URL` | `https://ghumoo-ml.onrender.com` | URL of your deployed ML microservice |
5. Click **Deploy Web Service**.
6. Verify deployment:
   ```bash
   curl https://ghumoo-backend.onrender.com/health
   # Expected response: {"ok":true,"name":"ghumoo-server","status":"healthy","db":"connected"}
   ```

---

## 4. Deploying the React Frontend (Vercel)

1. Sign in to [Vercel](https://vercel.com).
2. Click **Add New...** → **Project**.
3. Import your GitHub repository.
4. Set the following project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `ghumo` *(Click "Edit" and choose `ghumo`)*
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Configure Environment Variables in Vercel:
   | Key | Value | Description |
   |---|---|---|
   | `VITE_API_URL` | `https://ghumoo-backend.onrender.com` | Backend API URL (no trailing slash) |
6. Click **Deploy**.
7. Vercel automatically deploys with SPA rewrites (`ghumo/vercel.json`) and outputs your live URL (e.g. `https://ghumoo.vercel.app`).
8. Return to your Render backend and confirm `FRONTEND_URL` and `CORS_ORIGINS` match the assigned Vercel URL.

---

## 5. Custom Domain & DNS Configuration

To configure a custom domain (e.g., `ghumoo.com` and `api.ghumoo.com`):

### Frontend (`ghumoo.com`):
1. In Vercel Project Settings → **Domains**, enter `ghumoo.com`.
2. In your DNS registrar (GoDaddy, Namecheap, Cloudflare), add:
   - **Type**: `A`, **Name**: `@`, **Value**: `76.76.21.21`
   - **Type**: `CNAME`, **Name**: `www`, **Value**: `cname.vercel-dns.com`
3. Vercel automatically provisions a free Let's Encrypt SSL/TLS certificate.

### Backend (`api.ghumoo.com`):
1. In Render Service Settings → **Custom Domains**, add `api.ghumoo.com`.
2. In your DNS registrar, add:
   - **Type**: `CNAME`, **Name**: `api`, **Value**: `ghumoo-backend.onrender.com`
3. Render automatically provisions an SSL certificate.
4. Update `VITE_API_URL` in Vercel to `https://api.ghumoo.com`.

---

## 6. Cold-Start Realities & Free-Tier Operational Notes

Render's free tier spins down inactive web services after 15 minutes of zero traffic.
- **Cold Start Duration**: 30–50 seconds on initial wake-up.
- **Client Resilience**: The GhumoO frontend includes an automatic 15s retry mechanism and friendly loading states.
- **Mitigation (Optional / Free)**: Set up a free uptime monitor (e.g., [UptimeRobot](https://uptimerobot.com) or [Cron-job.org](https://cron-job.org)) that pings `https://your-backend.onrender.com/health` every 10 minutes to keep instances warm during active hours.

---

## 7. Pre-Flight Verification Checklist

- [x] Frontend builds with zero TypeScript / Vite bundle errors (`npm run build`).
- [x] Route-level lazy loading (`React.lazy` + `Suspense`) splits bundle into small on-demand chunks.
- [x] Backend passes all integration, security, and auth tests (`test_server_complete.ts`).
- [x] Security headers active via `helmet`.
- [x] Rate limiting active via `express-rate-limit` on `/login`, `/register`, and `/api`.
- [x] NoSQL injection queries sanitized via `sanitizeMongoInput`.
- [x] ML microservice passes all 12 test assertions (`test_ml_service_complete.py`).
- [x] Google OR-Tools TSP solver and K-Means geographic clustering active.
- [x] Leaflet map configured with CartoDB dark tiles and sequence numbered markers.
- [x] No hardcoded credentials or `.env` files committed.
