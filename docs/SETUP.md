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
# Port 5001 avoids macOS AirPlay Receiver on port 5000
PORT=5001
MONGO_URI=mongodb://localhost:27017/billora_invoices
# For remote/Atlas MongoDB (replace placeholders with your credentials in .env, never commit):
# MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/billora_invoices
```

### Environment Variables

| Variable | Location | Default in Code | Purpose |
|---|---|---|---|
| `PORT` | `backend/.env` | `5000` (if unset; `.env.example` sets `5001`) | Port for Express HTTP server |
| `MONGO_URI` | `backend/.env` | `mongodb://localhost:27017/billora_invoices` | MongoDB connection string |
| `VITE_API_TARGET` | Frontend shell env | `http://localhost:5001` | Target URL for Vite's `/api` dev proxy |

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

> **Note:** `vite preview` does not run the dev-server `server.proxy` middleware for production deployments, and `frontend/src/api/axios.ts` targets relative `/api`. Production hosting and reverse-proxy configuration are `TBD`.

---

## 5. PDF Jurisdiction Clause Configuration

In [backend/src/utils/generatePDF.ts](../backend/src/utils/generatePDF.ts):

```ts
const JURISDICTION_CITY = '[JURISDICTION_CITY]';
```

While this constant is empty or matches `[...]`, the PDF Terms & Conditions section renders only Payment Terms (15 days) and Late Fees (2% per month). Set `JURISDICTION_CITY` to a city name (e.g., `'Bengaluru'`) and rebuild to include clause 3 (`All disputes are subject to <city> jurisdiction only.`).

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Port `5000` already in use or `403` from AirPlay on macOS | macOS Control Center / AirPlay Receiver listens on port `5000` | Ensure `PORT=5001` is set in `backend/.env` |
| Backend exits immediately on startup | MongoDB is not running or `MONGO_URI` is unreachable | Start local `mongod` or verify `MONGO_URI` credentials/network access |
| Frontend shows `"Failed to load invoices"` or `"Failed to load items"` | Backend stopped or Vite proxy points to wrong port | Check backend terminal and match `VITE_API_TARGET` to `PORT` |
| `₹` renders as missing glyph in PDF | Missing `backend/assets/fonts/Inter-*.ttf` | Verify `Inter-Regular.ttf` and `Inter-Bold.ttf` exist in `backend/assets/fonts/` |
