# Changelog

All notable changes to BILLORA are documented in this file.

Version numbers reflect `backend/package.json` and `frontend/package.json`, and entries are grounded in git history.

---

## [Unreleased]

- Added split-deployment support for Vercel (frontend) and Render (backend) with `frontend/vercel.json`, `frontend/.env.example`, `VITE_API_URL`, `GET /health`, and `docs/DEPLOYMENT.md`.
- Added shared-password login (`POST /api/auth/login` with constant-time check, rate limiting, and 12-hour HMAC-SHA256 Bearer tokens), production `CORS_ORIGIN` enforcement, frontend Login page and Sidebar Logout button, and runtime `JURISDICTION_CITY` env support.
- Removed CONTRIBUTING.md and pull request template; project is not accepting contributions.
- Removed MIT license; project is all rights reserved.
- Added technical documentation suite under `docs/` (`ARCHITECTURE.md`, `API.md`, `DATA_MODEL.md`, `SETUP.md`, `DESIGN_SYSTEM.md`, `PDF_GENERATION.md`, `TESTING.md`, `DECISIONS.md`, `ROADMAP.md`, `CASE_STUDY.md`).
- Added project and community files (`CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, and `.github/` issue/PR templates), captured UI screenshots in `docs/images/`, and expanded `README.md`.

---

## [1.0.0]

Initial release of BILLORA (`c97178e` — `feat: initial commit of BILLORA`).

### Added
- **Backend (`billora-backend` `1.0.0`):**
  - Express + TypeScript API server with MongoDB/Mongoose connection (`backend/src/index.ts`).
  - `Item`, `Invoice`, and `Counter` Mongoose models (`backend/src/models/`).
  - `/api/items` CRUD endpoints (`GET`, `POST`, `PUT`, `DELETE`) with input validation.
  - `/api/invoices` endpoints (`GET`, `GET /:id`, `POST`, `GET /:id/pdf`, `DELETE`) with server-side validation, calculation recomputation, and atomic per-year `INV-YYYY-XXXX` numbering.
  - A4 PDFKit generator (`backend/src/utils/generatePDF.ts`) with bundled `Inter-Regular.ttf` and `Inter-Bold.ttf` fonts (`₹` support), multi-page table headers, non-splitting totals/terms blocks, and `Page X of Y` footers.
- **Frontend (`billora-frontend` `1.0.0`):**
  - React 18 + TypeScript + Vite + Tailwind CSS application with responsive sidebar shell and `react-hot-toast` notifications.
  - `Dashboard`, `ItemsPage`, `AddItemPage`, `EditItemPage`, `ViewItemPage`, `NewInvoicePage`, and `InvoiceDetailPage` views.
  - Live client-side line-item and invoice calculation helpers (`frontend/src/utils/calculations.ts`) and `en-IN` currency/date formatters (`frontend/src/utils/format.ts`).
