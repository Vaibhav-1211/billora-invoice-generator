# BILLORA Invoice Generator

A full-stack invoice and item catalog application built with React 18, TypeScript, Vite, Tailwind CSS, Express, Mongoose, MongoDB, and PDFKit.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)

## Live Demo & Case Study

- **Web App:** [billora-invoice-generator-alpha.vercel.app](https://billora-invoice-generator-alpha.vercel.app)
- **Portfolio:** [vaibhav-kabira.vercel.app](https://vaibhav-kabira.vercel.app)
- **Portfolio Case Study:** [vaibhav-kabira.vercel.app/projects/billora-full-stack-invoice-generator-with-react-node-js-and-mongo-db](https://vaibhav-kabira.vercel.app/projects/billora-full-stack-invoice-generator-with-react-node-js-and-mongo-db)
- **Repo Case Study:** [docs/CASE_STUDY.md](./docs/CASE_STUDY.md)

> **Current Scope Limitations:** BILLORA is a single-workspace invoicing tool protected by **one shared password** (`APP_PASSWORD`) with 12-hour HMAC-SHA256 token login in production (optional in local development). There are **no user accounts or roles**, no email sending, and no statutory GST compliance (no GSTIN, HSN/SAC codes, CGST/SGST/IGST splits, or e-invoicing—only per-line `5%`, `12%`, or `18%` tax percentage arithmetic).

---

## Features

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

## Architecture Overview

```mermaid
flowchart LR
  User[Browser User] --> UI[React 18 Vite SPA]
  UI -->|HTTP JSON and PDF Blob| API[Express TypeScript API]
  API --> DB[(MongoDB via Mongoose)]
  API --> PDF[PDFKit with Inter TTF]
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for module layout and sequence flows.

---

## Folder Structure

```text
billora-invoice-generator/
├── backend/
│   ├── .env.example
│   ├── assets/fonts/          # Bundled Inter TTF fonts (SIL OFL 1.1)
│   └── src/
│       ├── index.ts           # Express server, CORS, auth guard, MongoDB connect
│       ├── controllers/       # invoiceController, itemController
│       ├── middleware/        # authMiddleware (Bearer HMAC token check)
│       ├── models/            # Counter, Invoice, Item Mongoose schemas
│       ├── routes/            # authRoutes, invoiceRoutes, itemRoutes
│       └── utils/             # auth (HMAC-SHA256) & generatePDF (PDFKit)
├── frontend/
│   ├── .env.example
│   └── src/
│       ├── api/axios.ts       # Axios client, token handling, PDF download
│       ├── components/        # Sidebar, PageHeader, LineItemRow, ConfirmModal, Icons
│       ├── pages/             # Dashboard, ItemsPage, Add/Edit/ViewItemPage, NewInvoicePage, InvoiceDetailPage, LoginPage
│       ├── types/             # Shared TypeScript interfaces
│       └── utils/             # calculations & format helpers
└── docs/
    ├── images/                # App screenshots
    └── *.md                   # Architecture, API, Data Model, PDF, Setup, Deployment, ADRs
```

---

## Quick Start

### Prerequisites

- **Node.js** `18+` (tested with Node 22+ / 26)
- **MongoDB** running locally on `localhost:27017` (or a MongoDB Atlas URI)

### 1. Clone & Configure Environment

```bash
git clone https://github.com/Vaibhav-1211/billora-invoice-generator.git
cd billora-invoice-generator
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env   # Optional locally; leave VITE_API_URL empty to use Vite proxy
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

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes (prod) | `development` or `production` |
| `PORT` | Optional | Listening port (`5001` locally; Render sets `PORT` automatically) |
| `MONGO_URI` | Yes | Local MongoDB or MongoDB Atlas URI |
| `APP_PASSWORD` | Prod only | Shared workspace login password |
| `AUTH_SECRET` | Prod only | HMAC-SHA256 signing secret (minimum 32 characters) |
| `CORS_ORIGIN` | Prod only | Exact frontend origin with no trailing slash |
| `JURISDICTION_CITY` | Optional | City name printed in the PDF jurisdiction clause |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Prod only | Deployed backend URL without trailing slash (leave empty locally to use Vite `/api` proxy) |
| `VITE_SITE_URL` | Prod only | Deployed frontend URL without trailing slash for Open Graph / Twitter previews |
| `VITE_DEMO_PASSWORD` | Optional | Public demo password shown on Login page (only for intentionally public demos) |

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

## Author

**Vaibhav Kabira** — Full-Stack Developer

- Portfolio: [vaibhav-kabira.vercel.app](https://vaibhav-kabira.vercel.app)
- LinkedIn: [linkedin.com/in/vaibhav-kabira-7a62a018a](https://www.linkedin.com/in/vaibhav-kabira-7a62a018a/)
- Upwork: [upwork.com/freelancers/~01c35bf743ba4fbc4c](https://www.upwork.com/freelancers/~01c35bf743ba4fbc4c)
- Email: [vaibhavkabira12@gmail.com](mailto:vaibhavkabira12@gmail.com)

---

Copyright (c) 2026 Vaibhav. All rights reserved.

Bundled `Inter` fonts in [backend/assets/fonts/](./backend/assets/fonts/) are licensed under SIL OFL 1.1 (see [backend/assets/fonts/LICENSE.txt](./backend/assets/fonts/LICENSE.txt)).
