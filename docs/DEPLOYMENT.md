# Deployment Guide (Split Vercel + Render + MongoDB Atlas)

BILLORA supports split deployment with the React frontend hosted on **Vercel**, the Express API hosted on **Render**, and persistence on **MongoDB Atlas**.

> **Important:** No live deployment URL is claimed in this repository. Replace all placeholder URLs (such as `https://<your-render-service>.onrender.com` and `https://<your-vercel-app>.vercel.app`) with your own provisioned service URLs.

---

## Deployment Architecture

```mermaid
flowchart LR
  User[Browser User] --> Vercel[Vercel React SPA]
  Vercel -->|VITE_API_URL HTTPS Bearer Token| Render[Render Express API]
  Render --> Atlas[(MongoDB Atlas)]
  Render --> Fonts[Inter TTF Assets]
```

---

## Recommended Deploy Order

1. **Provision MongoDB Atlas** and obtain your `MONGO_URI` connection string.
2. **Deploy the Backend to Render** (initially with a placeholder `CORS_ORIGIN`, then verify `/health`).
3. **Deploy the Frontend to Vercel** with `VITE_API_URL` pointing to your Render service URL.
4. **Update `CORS_ORIGIN` on Render** to your exact Vercel production URL (no trailing slash) and trigger a redeploy/restart so production CORS allows the frontend origin.

---

## Step 1: MongoDB Atlas Setup

1. Create a MongoDB Atlas cluster and database (for example `billora_invoices`).
2. Create a database user with read/write permissions on that database.
3. Under **Network Access**, allow access from your Render service (either Render's outbound static IPs if on a paid plan, or `0.0.0.0/0` if using dynamic outbound IPs—relying on strong database credentials and TLS).
4. Copy the SRV connection string (`mongodb+srv://<username>:<password>@<cluster>.mongodb.net/billora_invoices?retryWrites=true&w=majority`).

---

## Step 2: Render Backend Settings

Create a **Web Service** on Render connected to this repository:

| Setting | Value |
|---|---|
| **Root Directory** | `backend` |
| **Build Command** | `npm ci --include=dev && npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/health` |

### Backend Environment Variables

Set these in the Render dashboard (**Environment**):

| Variable | Required | Value / Notes |
|---|---|---|
| `NODE_ENV` | Yes | `production` |
| `MONGO_URI` | Yes | MongoDB Atlas SRV URI |
| `APP_PASSWORD` | Yes | Shared workspace login password (server refuses to start if missing) |
| `AUTH_SECRET` | Yes | Random secret **at least 32 characters** for HMAC-SHA256 token signing (e.g., `openssl rand -hex 32`) |
| `CORS_ORIGIN` | Yes | Exact Vercel frontend URL with **no trailing slash** (e.g., `https://<your-vercel-app>.vercel.app`) |
| `JURISDICTION_CITY` | No | Optional city name for clause 3 in generated PDF Terms & Conditions |
| `PORT` | Managed | Automatically injected by Render (`backend/src/index.ts` binds `process.env.PORT`) |

After deploying, verify `GET https://<your-render-service>.onrender.com/health` returns `{"status":"ok"}`.

---

## Step 3: Vercel Frontend Settings

Import this repository into **Vercel** as a new project:

| Setting | Value |
|---|---|
| **Root Directory** | `frontend` |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

### Frontend Environment Variables

| Variable | Value |
|---|---|
| `VITE_API_URL` | Your Render backend URL without a trailing slash (e.g., `https://<your-render-service>.onrender.com`) |
| `VITE_SITE_URL` | Your exact Vercel frontend URL without a trailing slash (e.g., `https://<your-vercel-app>.vercel.app`), used for Open Graph and Twitter preview URLs |
| `VITE_DEMO_PASSWORD` | Optional; if set, displays a demo password card on the Login screen (leave unset for private deployments) |

Note: Any `VITE_DEMO_PASSWORD` shown on the login screen is intentionally public in the client bundle.

### Client-Side Routing

[frontend/vercel.json](../frontend/vercel.json) rewrites all paths (`/(.*)`) to `/index.html` so refreshing deep routes like `/invoice/:id` or `/items/edit/:id` serves the SPA instead of a Vercel 404.

---

## Step 4: Finalize CORS on Render

1. Copy the exact production URL assigned by Vercel (for example `https://<your-vercel-app>.vercel.app`, with **no trailing slash**).
2. Set `CORS_ORIGIN` on Render to that exact URL and redeploy/restart the Render service.
3. Open the Vercel app in your browser, enter `APP_PASSWORD` on the Login screen, and verify Dashboard loading, invoice creation, and PDF download.

---

## Rotating `APP_PASSWORD` and `AUTH_SECRET`

1. **Generate new values:**
   - Choose a new strong `APP_PASSWORD`.
   - Generate a new `AUTH_SECRET` (`>= 32` characters), for example:
     ```bash
     openssl rand -hex 32
     ```
2. **Update Render Environment Variables** with the new `APP_PASSWORD` and/or `AUTH_SECRET` and trigger a restart/redeploy.
3. **Effect of rotation:**
   - Rotating `APP_PASSWORD` immediately requires the new password for future logins, while already-issued tokens remain valid until they expire (up to 12 hours).
   - Rotating `AUTH_SECRET` immediately invalidates **all** active Bearer tokens; any open browser session will receive HTTP `401` on its next API call, clear `sessionStorage`, and return to the Login page.
