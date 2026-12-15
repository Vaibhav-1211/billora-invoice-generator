# BILLORA Invoice Generator

A full-stack invoice generation system built with React, TypeScript, Node.js, Express, MongoDB, Tailwind CSS, and PDFKit.

## Prerequisites

- **Node.js** 18 or higher (tested with Node 22+ / 26)
- **MongoDB Community Server** running locally on `localhost:27017`  
  (or a **MongoDB Atlas** cluster URI)

---

## Local Setup & Run Instructions

### 1. Configure Environment Variables

Copy the example environment file and verify the local settings:

```bash
cp backend/.env.example backend/.env
```

Default `backend/.env`:

```env
# Port 5001 avoids macOS AirPlay Receiver on port 5000
PORT=5001
MONGO_URI=mongodb://localhost:27017/billora_invoices
```

> **Note:** If you run the backend on a different port, set `VITE_API_TARGET=http://localhost:<PORT>` before starting the frontend dev server so Vite's `/api` proxy points to your backend port.

### 2. Install Dependencies

```bash
cd backend && npm ci
cd ../frontend && npm ci
```

### 3. Start Backend & Frontend (Development)

In terminal 1:

```bash
cd backend
npm run dev
```

Backend runs at `http://localhost:5001` (`GET /` returns `{"message":"BILLORA API running"}`).

In terminal 2:

```bash
cd frontend
npm run dev
```

Frontend runs at `http://localhost:5173`.

### 4. Production Build

```bash
cd backend && npm run build && npm start
cd ../frontend && npm run build && npm run preview
```

---

## PDF Configuration & Fonts

- `backend/src/utils/generatePDF.ts` embeds static `Inter-Regular.ttf` and `Inter-Bold.ttf` from `backend/assets/fonts/` (licensed under SIL OFL 1.1; see `backend/assets/fonts/LICENSE.txt`) so `₹` currency symbols render cleanly in both dev and compiled `dist/` builds.
- To include a jurisdiction clause in the PDF terms, set `JURISDICTION_CITY` in `backend/src/utils/generatePDF.ts` to your city name. While empty or a `[...]` placeholder, the jurisdiction line is omitted.

---

## How to Use

1. Open `http://localhost:5173`
2. Click **Items** in the sidebar — add items with name, description, variants, and base price (`> 0`)
3. Click **New Invoice** — enter customer details (name, phone, email, billing address)
4. Add line items, select items/variants, set quantity, GST (`5%`, `12%`, `18%`), and discount (`%` or `₹`)
5. Watch subtotal, discount, GST, and grand total calculate **live** as you edit
6. Click **Save Invoice** — invoice is saved to MongoDB with an atomic sequential per-year number (`INV-YYYY-XXXX`)
7. Click **Download PDF** — generates and downloads a multi-page-aware A4 PDF with `₹` amounts and page numbers
8. Click **Dashboard** — view invoice history, revenue stats, preview invoices, download PDFs, or delete invoices

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| Database | MongoDB + Mongoose |
| PDF | PDFKit + Inter TTF (`₹` support) |
| Notifications | `react-hot-toast` |

---

## API Endpoints

### Items
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/items` | List all items |
| POST | `/api/items` | Create new item |
| PUT | `/api/items/:id` | Update item |
| DELETE | `/api/items/:id` | Delete item |

### Invoices
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/invoices` | List all invoices (summary) |
| GET | `/api/invoices/:id` | Get full invoice |
| POST | `/api/invoices` | Create invoice (atomic per-year numbering) |
| GET | `/api/invoices/:id/pdf` | Download formatted PDF |
| DELETE | `/api/invoices/:id` | Delete invoice |
