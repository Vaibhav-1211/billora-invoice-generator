# BILLORA — Engineering Case Study

## Overview

**BILLORA** is a full-stack invoice generator and item catalog application I built with React 18, TypeScript, Vite, Tailwind CSS, Express, Mongoose, MongoDB, and PDFKit. It lets a user manage products and services with custom variants, build multi-line invoices with live `₹` subtotal, discount, and tax calculations, store immutable invoice snapshots in MongoDB with sequential per-year numbering (`INV-YYYY-XXXX`), and download multi-page A4 PDFs.

- **Timeframe:** `[ADD: how long it took to design, build, and refine]`
- **Repository:** [README](../README.md) · [Architecture](./ARCHITECTURE.md) · [Decisions](./DECISIONS.md)

---

## Problem

`[ADD: why I built BILLORA and the specific problem or motivation behind starting this project]`

From a technical standpoint, invoicing software looks deceptively simple on the surface—a form, a table, and a PDF button—but breaks quickly around edge cases:
- Deleting an invoice can cause naive `count + 1` numbering schemes to collide on duplicate keys.
- Floating-point rounding drift between browser previews, database persistence, and PDF output undermines trust in financial totals.
- Mutating or deleting a catalog item can silently rewrite historical invoices if invoices reference live catalog records instead of snapshots.
- Default PDF fonts fail to render Indian Rupee (`₹`) symbols, and naive PDF generation clips totals or rows across page breaks.

---

## Goals and Constraints

### Goals
- **Consistent financial math:** Ensure line-item and invoice totals calculated live in the React UI match the MongoDB record and downloaded PDF to the exact paisa.
- **Immutable historical records:** Keep saved invoices unaffected by later edits or deletions in the item catalog.
- **Print-ready A4 PDFs:** Generate clean, multi-page-aware PDFs with proper `₹` typography, repeated table headers, unbroken totals/terms blocks, and `Page X of Y` footers.
- **Responsive, cohesive UI:** Deliver an interface that works cleanly on both desktop and mobile viewports with matching visual tokens across web and PDF.

### Constraints & Explicit Boundaries
- **Scope:** Built as a single-workspace invoicing tool—intentionally without user authentication, email sending, or statutory GST compliance (no GSTIN, HSN/SAC codes, CGST/SGST/IGST splits, or e-invoicing).
- **Local macOS development:** Avoided port `5000` (often bound by macOS AirPlay Receiver) by defaulting `backend/.env.example` and the Vite dev proxy to port `5001`.
- **Verification:** No automated test runner was configured; verification relied on strict TypeScript compilation (`strict: true`) and structured manual QA.

---

## My Role

I designed and implemented BILLORA end-to-end across the stack:
- Defined the MongoDB/Mongoose data models (`Item`, `Invoice`, `Counter`) and Express REST API.
- Built the React 18 + TypeScript single-page application, custom Tailwind design system, and inline SVG icon library.
- Implemented the PDFKit layout engine and bundled `Inter` font pipeline.
- Executed manual QA across validation, concurrency, rounding, snapshot isolation, multi-page PDF pagination, and responsive viewports, followed by a complete technical documentation suite.

---

## Tech Stack

| Layer | Choice | Role in BILLORA |
|---|---|---|
| Frontend | React 18, TypeScript, Vite | Component UI, strict type checking, and `/api` dev proxy |
| Styling | Tailwind CSS + custom CSS layer | Neutral/indigo token palette, reusable card/button/input classes |
| Routing & HTTP | `react-router-dom` v6, Axios, `react-hot-toast` | Client routing, JSON/Blob requests, toast feedback |
| Backend | Node.js, Express, TypeScript | REST API, request validation, authoritative total calculation |
| Database | MongoDB + Mongoose | Document persistence, schema hooks, atomic `Counter` updates |
| PDF Engine | PDFKit + `Inter` TTF (`SIL OFL 1.1`) | Streaming A4 PDF generation with buffered page numbering |

---

## Architecture

The React SPA communicates over `/api` (proxied by Vite in development) with an Express backend that owns validation, authoritative math, atomic invoice numbering, and PDF streaming.

```mermaid
flowchart LR
  User[Browser User] --> UI[React TypeScript SPA]
  UI -->|HTTP JSON and PDF Blob| API[Express TypeScript API]
  API -->|Validate and Recompute| DB[(MongoDB Collections)]
  API -->|Stream A4 PDF| Fonts[PDFKit with Inter TTF]
```

- **Catalog (`/items`):** Supports creating, viewing, editing, and deleting items with `{ label, value }` variants.
- **Invoicing (`/new-invoice`, `/invoice/:id`, `/`):** Computes live previews in the browser, validates and recomputes authoritatively on `POST /api/invoices`, and streams PDFs from `GET /api/invoices/:id/pdf`.

For detailed diagrams and schemas, see [Architecture](./ARCHITECTURE.md) and [Data Model](./DATA_MODEL.md).

---

## Key Challenges and Solutions

### 1. Invoice Numbering Collisions After Deletion
- **Challenge:** Generating invoice numbers with `count + 1` fails as soon as an invoice is deleted (the count drops and collides with an existing `invoiceNumber`) or when two requests arrive concurrently.
- **Solution:** I introduced a dedicated `Counter` collection (`_id: "invoice-YYYY"`) incremented atomically via `findOneAndUpdate` with `$inc: { seq: 1 }`. When no counter exists for the current year, the controller scans existing `INV-YYYY-*` records to seed the highest sequence number and handles duplicate-key (`11000`) initialization races safely. I also run `await invoice.validate()` with a `'PENDING'` placeholder *before* incrementing the counter so invalid requests never waste sequence numbers. The fix was verified with concurrent creation requests and post-deletion creation.

### 2. Identical Rupee Totals Across UI, Database, and PDF
- **Challenge:** JavaScript binary floating-point arithmetic can drift between client-side live previews and server-side persistence if rounding happens inconsistently.
- **Solution:** I implemented `roundMoney` using `Math.round((value + Number.EPSILON) * 100) / 100` at every calculation boundary (`baseAmount`, `discountAmount`, `taxableAmount`, `gstAmount`, `rowTotal`, `subtotal`, `totalDiscount`, `totalGST`, and `grandTotal`) in [calculations.ts](../frontend/src/utils/calculations.ts) and mirrored it in [invoiceController.ts](../backend/src/controllers/invoiceController.ts). On `POST /api/invoices`, the backend discards client-submitted totals and recomputes everything authoritatively before saving.

### 3. Rendering `₹` Symbols in PDFKit
- **Challenge:** PDFKit's built-in standard fonts (such as Helvetica) lack the Indian Rupee (`₹`) glyph, causing broken characters in exported invoices.
- **Solution:** I bundled static `Inter-Regular.ttf` and `Inter-Bold.ttf` assets in [backend/assets/fonts/](../backend/assets/fonts/) under the SIL Open Font License 1.1 and registered them on every `PDFDocument` instance, resolving paths via `__dirname` so PDFs render identically under `ts-node-dev` and compiled `dist/` builds.

### 4. Multi-Page PDF Pagination Without Broken Blocks
- **Challenge:** Long line-item lists or multi-line item names and billing addresses can overflow a single A4 page, splitting table rows, totals boxes, or legal terms across page boundaries.
- **Solution:** In [generatePDF.ts](../backend/src/utils/generatePDF.ts), each row measures `doc.heightOfString` across all seven columns (`Math.max(24, maxTextHeight + 14)`) and triggers a new page with a repeated table header whenever `cursorY + rowHeight` exceeds `pageHeight - 64`. Both the `248×104` totals box and the Terms & Conditions block perform atomic fit checks before rendering so neither ever splits mid-box. Finally, `bufferPages: true` enables a post-render pass that stamps `Invoice: INV-YYYY-XXXX` on pages `2+` and `Page X of Y` footers on every page.

### 5. Historical Immutability via Line-Item Snapshots
- **Challenge:** If an invoice stored only `itemId` references and populated them at read time, changing a product's price or deleting it from `/items` would corrupt past invoices.
- **Solution:** `LineItemSchema` embeds `itemName`, `variant`, `basePrice`, and `rowTotal` alongside `itemId` at creation time, keeping every saved invoice and regenerated PDF independent of future catalog edits.

### 6. Dual-Layer Validation (19 Negative QA Cases)
- **Challenge:** Relying solely on HTML form attributes leaves the API exposed to malformed payloads, invalid contact formats, negative/over-100% discounts, or invalid MongoDB `ObjectId`s.
- **Solution:** During QA, I added explicit validation across both the React forms and Express controllers—covering 19 negative cases including missing customer fields, email regex, phone format and 7–15 digit bounds, empty line items, invalid item IDs, non-positive quantities/prices, allowed GST tiers (`5 | 12 | 18`), invalid discount types, negative discounts, `> 100%` percentage discounts, and absolute discounts exceeding row base amounts.

---

## Design Approach

I executed a full rebrand and re-theme using a cohesive token system in [tailwind.config.js](../frontend/tailwind.config.js) and [index.css](../frontend/src/index.css) rather than ad-hoc utility classes:
- **Palette & Hierarchy:** Light neutral canvas (`#F7F7F8`), crisp white cards (`#FFFFFF`) with `1px` `#E5E7EB` borders, charcoal primary actions (`#1F2937`), muted slate metadata (`#5F6673`), and indigo (`#4F46E5`) reserved for active navigation, focus rings, and `.invoice-badge` pills.
- **Brand & Icons:** Built a custom `BilloraWordmark` SVG, matching `favicon.svg`, and 16 lightweight inline stroke icons in [Icons.tsx](../frontend/src/components/Icons.tsx) with zero external icon-pack bloat.
- **Responsive Layout:** Fixed `240px` sidebar on desktop (`lg+`) collapsing into a slide-over drawer with a sticky mobile header below `1024px`, paired with `tabular-nums` alignment and horizontally scrollable tables (`overflow-x-auto`) so dense line-item grids remain usable on smaller screens.
- **Cross-Medium Consistency:** Reused the exact hex palette and `Inter` typography inside [generatePDF.ts](../backend/src/utils/generatePDF.ts) so downloaded PDFs feel like a direct extension of the web UI.

---

## Outcome

BILLORA ships with an item catalog, live-calculated invoice builder, atomic per-year sequential numbering, immutable invoice snapshots, and multi-page A4 PDF export, verified against strict TypeScript builds (`tsc` / `vite build`) and a manual QA matrix across validation, decimal rounding, concurrency, PDF pagination, and responsive layouts.

**What I learned:**
`[ADD: 2–3 concrete takeaways from building, debugging, and documenting BILLORA]`

---

## Limitations

To be transparent about the current state of the codebase:
- **No authentication or authorization:** All routes and pages are open, and [backend/src/index.ts](../backend/src/index.ts) uses open `cors()`—making the app suitable for local or trusted environments only (see [Security Policy](../SECURITY.md)).
- **No automated test suite yet:** Verification currently depends on TypeScript compilation and manual QA (detailed in [Testing & Verification](./TESTING.md)).
- **No statutory GST compliance or email sending:** The app calculates `5%`/`12%`/`18%` line-item tax math only; it does not support GSTIN, HSN/SAC codes, CGST/SGST/IGST splits, e-invoicing, or emailing invoices.
- **Minor UX/API trade-offs:** `EditItemPage` and `ViewItemPage` filter `/api/items` client-side (no `GET /api/items/:id`), `LineItemRow` locks unit `basePrice` to the catalog item in the UI, and `JURISDICTION_CITY` is configured as a code constant rather than an environment variable.

---

## What I Would Do Next

1. **Automated test suite & CI:** Add `Vitest` + `Supertest` + `mongodb-memory-server` tests for calculation parity, validation edge cases, concurrent `Counter` numbering, and PDF generation, plus React Testing Library / Playwright coverage.
2. **Authentication & scoped CORS:** Add user authentication, session/token middleware, and environment-configured CORS origins before any public deployment.
3. **Shared calculation package & item endpoint:** Deduplicate `roundMoney` and line/invoice math into a shared TypeScript module and add `GET /api/items/:id`.
4. **Runtime configuration:** Move `JURISDICTION_CITY` and business profile details out of constants into environment/database settings.
