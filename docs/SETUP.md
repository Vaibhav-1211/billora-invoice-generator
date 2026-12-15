# Local Setup & Operations Guide

## Prerequisites

- **Node.js:** `18+` (root [README.md](../README.md) notes tested with Node 22+ / 26)
- **npm:** Included with Node.js (both `backend/` and `frontend/` include `package-lock.json`)
- **MongoDB:** MongoDB Community Server running locally on `localhost:27017`, or a MongoDB Atlas connection string

---

## 1. Environment Configuration

Copy the backend environment template:

```bash
cp backend/.env.example backend/.env
```

Contents of [backend/.env.example](../backend/.env.example):

```env
NODE_ENV=development
PORT=5001
MONGO_URI=mongodb://localhost:27017/billora_invoices
APP_PASSWORD=
AUTH_SECRET=
CORS_ORIGIN=
JURISDICTION_CITY=
```

Optionally copy `frontend/.env.example` if overriding the API origin locally (leave `VITE_API_URL` empty in dev to use Vite's `/api` proxy).

### Environment Variables

| Variable | Location | Default in Code | Purpose |
|---|---|---|---|
| `NODE_ENV` | `backend/.env` | `undefined` (dev) | Enables strict auth, `AUTH_SECRET`, and `CORS_ORIGIN` checks when `production` |
| `PORT` | `backend/.env` | `5000` (if unset; `.env.example` sets `5001`) | Port for Express HTTP server |
| `MONGO_URI` | `backend/.env` | `mongodb://localhost:27017/billora_invoices` | MongoDB connection string |
| `APP_PASSWORD` | `backend/.env` | Unset (auth off in dev) | Shared workspace login password (required in production) |
| `AUTH_SECRET` | `backend/.env` | Unset (auth off in dev) | HMAC-SHA256 signing secret, min 32 chars in production |
| `CORS_ORIGIN` | `backend/.env` | Unset (open in dev) | Exact allowed frontend origin with no trailing slash (required in production) |
| `JURISDICTION_CITY` | `backend/.env` | `'[JURISDICTION_CITY]'` | Optional city name for clause 3 in generated PDF Terms & Conditions |
| `VITE_API_TARGET` | Frontend shell env | `http://localhost:5001` | Target URL for Vite's `/api` dev proxy |
| `VITE_API_URL` | `frontend/.env` | Empty (uses `/api`) | Backend base URL for split production builds (Vercel) |

---

## 2. Install Dependencies

Install backend and frontend packages separately (there is no root `package.json`):

```bash
cd backend && npm ci
cd ../frontend && npm ci
```

---

## 3. Run in Development

Start the backend and frontend in separate terminals:

**Terminal 1 — Backend API (`ts-node-dev` with auto-restart):**

```bash
cd backend
npm run dev
```

Verify the server is up:

```bash
curl http://localhost:5001/
# {"message":"BILLORA API running"}
```

**Terminal 2 — Frontend SPA (Vite dev server):**

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. Requests to `/api/*` are proxied by [vite.config.ts](../frontend/vite.config.ts) to `http://localhost:5001` (or `VITE_API_TARGET`).

If your backend uses a non-default port (for example `5050`), start Vite with:

```bash
VITE_API_TARGET=http://localhost:5050 npm run dev
```

---

## 4. Production Build & Preview

**Backend (`tsc` -> `backend/dist/`):**

```bash
cd backend
npm run build
npm start
```

`npm start` executes `node dist/index.js`. Note that [generatePDF.ts](../backend/src/utils/generatePDF.ts) resolves fonts relative to `__dirname` (`../../assets/fonts`), which works identically from both `backend/src/utils/` and `backend/dist/utils/`.

**Frontend (`tsc && vite build` -> `frontend/dist/`):**

```bash
cd frontend
npm run build
npm run preview
```

> **Note:** `vite preview` does not run the dev-server `server.proxy` middleware for production deployments. For split production hosting on Vercel + Render, see [Deployment Guide](./DEPLOYMENT.md).

---

## 5. PDF Jurisdiction Clause Configuration

In [backend/src/utils/generatePDF.ts](../backend/src/utils/generatePDF.ts), `JURISDICTION_CITY` is read from `process.env.JURISDICTION_CITY` (defaulting to `'[JURISDICTION_CITY]'`).

While this value is empty or matches `[...]`, the PDF Terms & Conditions section renders only Payment Terms (15 days) and Late Fees (2% per month). Set `JURISDICTION_CITY` in `backend/.env` (or Render environment variables) to a city name (e.g., `Bengaluru`) to include clause 3 (`All disputes are subject to <city> jurisdiction only.`).

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Port `5000` already in use or `403` from AirPlay on macOS | macOS Control Center / AirPlay Receiver listens on port `5000` | Ensure `PORT=5001` is set in `backend/.env` |
| Backend exits immediately on startup | MongoDB is not running or `MONGO_URI` is unreachable | Start local `mongod` or verify `MONGO_URI` credentials/network access |
| Frontend shows `"Failed to load invoices"` or `"Failed to load items"` | Backend stopped or Vite proxy points to wrong port | Check backend terminal and match `VITE_API_TARGET` to `PORT` |
| `₹` renders as missing glyph in PDF | Missing `backend/assets/fonts/Inter-*.ttf` | Verify `Inter-Regular.ttf` and `Inter-Bold.ttf` exist in `backend/assets/fonts/` |
