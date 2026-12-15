# BILLORA Invoice Generator

A full-stack invoice and item catalog application built with React 18, TypeScript, Vite, Tailwind CSS, Express, Mongoose, MongoDB, and PDFKit.

> **Current Scope Limitations:** BILLORA is a single-workspace invoicing tool protected by **one shared password** (`APP_PASSWORD`) with 12-hour HMAC-SHA256 token login in production (optional in local development). There are **no user accounts or roles**, no email sending, and no statutory GST compliance (no GSTIN, HSN/SAC codes, CGST/SGST/IGST splits, or e-invoicing—only per-line `5%`, `12%`, or `18%` tax percentage arithmetic).

---

## Architecture Overview

```mermaid
flowchart LR
  User[Browser User] --> UI[React 18 Vite SPA]
  UI -->|HTTP JSON and PDF Blob| API[Express TypeScript API]
  API --> DB[(MongoDB via Mongoose)]
  API --> PDF[PDFKit with Inter TTF]
```

- **Authentication & CORS:** Single shared-password login (`POST /api/auth/login`, rate-limited) issuing 12-hour Bearer tokens in production, with CORS restricted to `CORS_ORIGIN`.
- **Catalog Management (`/items`):** Create, view, edit, and delete products/services with optional `{ label, value }` variants and positive base prices.
- **Invoice Builder (`/new-invoice`):** Capture customer details, add line items, apply `5%`/`12%`/`18%` tax and `%` or `₹` discounts with live totals, and save with server-authoritative calculation.
- **Atomic Per-Year Numbering:** Assigns `INV-YYYY-XXXX` sequentially using a MongoDB `Counter` document (`invoice-YYYY`), with automatic `dueDate` (`invoiceDate + 15 days`).
- **A4 PDF Export (`/api/invoices/:id/pdf`):** Streams multi-page-aware PDFs with embedded `Inter` TTF fonts for clean `₹` rendering, non-splitting totals/terms blocks, and `Page X of Y` footers.
- **Dashboard (`/` & `/invoice/:id`):** View invoice history, aggregate totals, inspect full invoice snapshots, download PDFs, or delete invoices.

---

## Screenshots

### Dashboard — Invoice History
![BILLORA Dashboard — Invoice History](docs/images/dashboard.png)

### Item & Inventory Management
![BILLORA Items — Item & Inventory Management](docs/images/items.png)

### Create New Invoice (Live Calculations)
![BILLORA New Invoice — Live GST & Discount Calculation](docs/images/new-invoice.png)

### Invoice Details
![BILLORA Invoice Detail — Snapshot & Summary](docs/images/invoice-detail.png)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React `18.2`, TypeScript `5.1`, Vite `4.4`, Tailwind CSS `3.3`, `react-router-dom`, `axios`, `react-hot-toast` |
| Backend | Node.js, Express `4.18`, TypeScript `5.1` |
| Database | MongoDB + Mongoose `7.5` |
| PDF | PDFKit `0.15` + bundled `Inter-Regular.ttf` / `Inter-Bold.ttf` (SIL OFL 1.1) |

---

## Quick Start

### Prerequisites

- **Node.js** `18+` (tested with Node 22+ / 26)
- **MongoDB** running locally on `localhost:27017` (or a MongoDB Atlas URI)

### 1. Configure Environment & Install

```bash
cp backend/.env.example backend/.env
cd backend && npm ci
cd ../frontend && npm ci
```

Default `backend/.env`:

```env
# Port 5001 avoids macOS AirPlay Receiver on port 5000
PORT=5001
MONGO_URI=mongodb://localhost:27017/billora_invoices
```

> If you change `PORT`, start Vite with `VITE_API_TARGET=http://localhost:<PORT> npm run dev`.

### 2. Start Development Servers

Terminal 1 (Backend on `http://localhost:5001`):

```bash
cd backend && npm run dev
```

Terminal 2 (Frontend on `http://localhost:5173`):

```bash
cd frontend && npm run dev
```

### 3. Production Build

```bash
cd backend && npm run build && npm start
cd ../frontend && npm run build && npm run preview
```

See [Local Setup & Operations Guide](./docs/SETUP.md) for full configuration and troubleshooting details.

---

## API Summary

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Status check (`{"message":"BILLORA API running"}`) |
| `GET` | `/health` | Unauthenticated health check (`{"status":"ok"}`) |
| `POST` | `/api/auth/login` | Exchange shared `APP_PASSWORD` for 12-hour Bearer token |
| `GET` | `/api/items` | List all items (newest first) |
| `POST` | `/api/items` | Create item |
| `PUT` | `/api/items/:id` | Update item |
| `DELETE` | `/api/items/:id` | Delete item |
| `GET` | `/api/invoices` | List invoice summaries (newest first) |
| `GET` | `/api/invoices/:id` | Get full invoice document |
| `POST` | `/api/invoices` | Create invoice (server-computed totals + `INV-YYYY-XXXX`) |
| `GET` | `/api/invoices/:id/pdf` | Stream formatted A4 PDF |
| `DELETE` | `/api/invoices/:id` | Delete invoice |

See [API Reference](./docs/API.md) for request/response schemas and validation rules.

---

## Documentation

### Technical Docs
- [Architecture](./docs/ARCHITECTURE.md) — System context, module layout, and request/numbering flows
- [API Reference](./docs/API.md) — REST endpoints, validation constraints, and examples
- [Data Model](./docs/DATA_MODEL.md) — Mongoose schemas, hooks, and snapshot semantics
- [Local Setup & Operations](./docs/SETUP.md) — Environment variables, dev/build commands, and troubleshooting
- [Deployment Guide](./docs/DEPLOYMENT.md) — Split deployment on Vercel, Render, and MongoDB Atlas
- [Design System](./docs/DESIGN_SYSTEM.md) — Tailwind tokens, component classes, icons, and layout shell
- [PDF Generation](./docs/PDF_GENERATION.md) — PDFKit A4 layout, pagination, fonts, and jurisdiction config
- [Testing & Verification](./docs/TESTING.md) — Build checks, manual test matrix, and automated testing gap
- [Architecture Decisions (ADRs)](./docs/DECISIONS.md) — Rationale for numbering, snapshots, math parity, and tooling

### Project & Community
- [Case Study](./docs/CASE_STUDY.md) — Engineering case study covering challenges, design approach, and trade-offs
- [Roadmap](./docs/ROADMAP.md)
- [Security Policy](./SECURITY.md)
- [Changelog](./CHANGELOG.md)

---

Copyright (c) 2026 Vaibhav. All rights reserved.

Bundled `Inter` fonts in [backend/assets/fonts/](./backend/assets/fonts/) are licensed under SIL OFL 1.1 (see [backend/assets/fonts/LICENSE.txt](./backend/assets/fonts/LICENSE.txt)).
