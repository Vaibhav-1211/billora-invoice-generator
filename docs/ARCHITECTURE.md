# Architecture

BILLORA is a full-stack invoice and item catalog application composed of a React 18 single-page application (`frontend/`) and a TypeScript Express REST API (`backend/`) backed by MongoDB via Mongoose.

> **Scope note:** BILLORA is protected in production by **one shared workspace password** (`APP_PASSWORD`) issuing 12-hour HMAC-SHA256 Bearer tokens, with CORS restricted to `CORS_ORIGIN` (in development, auth stays off when env vars are unset and CORS is open). There are **no user accounts**, no email sending, and no statutory GST compliance features (such as GSTIN, HSN/SAC codes, CGST/SGST/IGST breakdowns, or e-invoicing). Tax calculation is limited to per-line `5%`, `12%`, or `18%` percentage math.

## System Context

```mermaid
flowchart LR
  User[Browser User] --> Frontend[React Vite SPA]
  Frontend -->|HTTPS or Proxy /api Bearer Token| Proxy[Vite Dev Proxy or Direct VITE_API_URL]
  Proxy --> Backend[Express API Server]
  Backend --> Mongo[(MongoDB Database)]
  Backend --> Fonts[Inter TTF Font Assets]
  Backend -->|PDF Stream| Frontend
```

In development, Vite listens on port `5173` and proxies `/api/*` requests to `VITE_API_TARGET` (defaulting to `http://localhost:5001` in [vite.config.ts](../frontend/vite.config.ts)) while `VITE_API_URL` stays empty. In split production deployments (Vercel + Render), the frontend sets `VITE_API_URL` to the Render backend origin, sends `Authorization: Bearer <token>` on every `/api` request, and uses [vercel.json](../frontend/vercel.json) rewrites so deep routes resolve to `/index.html`. See [Deployment Guide](./DEPLOYMENT.md).

## Repository Structure

```text
.
├── backend/
│   ├── assets/fonts/          # Inter-Regular.ttf, Inter-Bold.ttf, SIL OFL 1.1 LICENSE.txt
│   └── src/
│       ├── index.ts           # Express app setup, CORS, JSON parser, MongoDB bootstrap
│       ├── models/            # Mongoose schemas: Item, Invoice, Counter
│       ├── routes/            # Express routers for /api/items and /api/invoices
│       ├── controllers/       # Validation, calculations, atomic numbering, handlers
│       └── utils/
│           └── generatePDF.ts # PDFKit A4 streaming generator
└── frontend/
    ├── index.html             # HTML shell and metadata
    ├── public/favicon.svg     # Vector B monogram favicon
    └── src/
        ├── App.tsx            # BrowserRouter, responsive shell, Toaster
        ├── api/axios.ts       # Typed Axios client and Blob PDF downloader
        ├── components/        # Sidebar, PageHeader, LineItemRow, ConfirmModal, Icons
        ├── pages/             # Route views for Dashboard, Items, and Invoices
        ├── types/index.ts     # Shared TypeScript interfaces
        └── utils/             # Currency/date formatters and calculation helpers
```

## Frontend Architecture

The frontend uses `react-router-dom` v6 inside [App.tsx](../frontend/src/App.tsx) with a persistent `240px` desktop sidebar (`lg:ml-[240px]`) and a slide-over mobile/tablet drawer paired with a sticky top header.

| Route | Page Component | Responsibility |
|---|---|---|
| `/` | `Dashboard` | Summary stats (count, total revenue, average, latest number) and invoice table |
| `/items` | `ItemsPage` | Catalog table with variant chips and view/edit/delete actions |
| `/items/new` | `AddItemPage` | Create catalog items with optional label/value variants |
| `/items/view/:id` | `ViewItemPage` | Read-only item details with edit/delete actions |
| `/items/edit/:id` | `EditItemPage` | Update item details and variants |
| `/new-invoice` | `NewInvoicePage` | Customer form, dynamic line items, live totals, save & PDF download |
| `/invoice/:id` | `InvoiceDetailPage` | Read-only invoice view with PDF download |

**State & data fetching:** Each page manages local React state (`useState`, `useEffect`, `useCallback`) and calls helper functions in [axios.ts](../frontend/src/api/axios.ts). User feedback uses `react-hot-toast`. Notice that [EditItemPage.tsx](../frontend/src/pages/EditItemPage.tsx) and [ViewItemPage.tsx](../frontend/src/pages/ViewItemPage.tsx) fetch the full `/api/items` list and filter by `:id` client-side because there is no `GET /api/items/:id` endpoint.

## Backend Architecture

[index.ts](../backend/src/index.ts) validates required production env vars (`APP_PASSWORD`, `AUTH_SECRET`, `CORS_ORIGIN`), configures CORS (restricted to `CORS_ORIGIN` in production; open in development), exposes unauthenticated `/health` and `/` checks, protects all `/api/*` routes except `/api/auth/login` via [authMiddleware.ts](../backend/src/middleware/authMiddleware.ts), connects to MongoDB via `mongoose.connect(MONGO_URI)`, and only starts listening on `process.env.PORT` once the database connection succeeds.

```mermaid
flowchart TD
  Req[Incoming Request] --> CORS[CORS Policy Check]
  CORS -->|/health or /| Health[Health Check JSON]
  CORS -->|/api| Auth[requireAuth Middleware]
  Auth -->|/api/auth/login| AuthCtrl[authRoutes]
  Auth -->|/api/items| ItemCtrl[itemController]
  Auth -->|/api/invoices| InvCtrl[invoiceController]
  ItemCtrl --> ItemModel[Item Model]
  InvCtrl --> InvModel[Invoice Model]
  InvCtrl --> CounterModel[Counter Model]
  InvCtrl --> PDFUtil[generateInvoicePDF]
  ItemModel --> DB[(MongoDB)]
  InvModel --> DB
  CounterModel --> DB
```

### Invoice Creation & Numbering Flow

Invoice creation is server-authoritative: the frontend computes live totals for immediate display using [calculations.ts](../frontend/src/utils/calculations.ts), while `createInvoice` in [invoiceController.ts](../backend/src/controllers/invoiceController.ts) re-validates every field and recomputes all monetary totals from `quantity`, `basePrice`, `gstPercent`, `discountType`, and `discountValue`.

```mermaid
sequenceDiagram
  participant UI as NewInvoicePage
  participant API as invoiceController
  participant Val as Invoice Model
  participant Ctr as Counter Collection
  participant DB as Invoices Collection

  UI->>API: POST /api/invoices
  API->>API: Validate customer and lineItems
  API->>API: Recompute rowTotal and invoice totals
  API->>Val: invoice.validate with PENDING number
  Val-->>API: Validation OK
  API->>Ctr: findOneAndUpdate invoice-YYYY inc seq 1
  alt Counter missing for year
    API->>DB: Scan max INV-YYYY-XXXX seq
    API->>Ctr: Create counter at maxSeq then increment
  end
  Ctr-->>API: Next sequence number
  API->>DB: invoice.save with INV-YYYY-XXXX
  DB-->>API: Saved document and dueDate hook
  API-->>UI: HTTP 201 Invoice JSON
```

## Key Architectural Characteristics

- **Snapshot immutability:** `LineItemSchema` stores `itemId`, `itemName`, `variant`, `basePrice`, and `rowTotal` at invoice creation time. Updating or deleting an item in the catalog does not retroactively alter historical invoices.
- **Pre-validation before counter increment:** `await invoice.validate()` runs while `invoiceNumber` is temporarily `'PENDING'` so failed schema validations do not burn sequential invoice numbers.
- **Streaming PDF generation:** `GET /api/invoices/:id/pdf` streams PDFKit output directly to the Express `Response` (`doc.pipe(res)`), buffering pages in memory (`bufferPages: true`) only long enough to stamp `Page X of Y` footers and page `2+` headers before `doc.end()`.

## Related Documentation

- [API Reference](./API.md)
- [Data Model](./DATA_MODEL.md)
- [PDF Generation](./PDF_GENERATION.md)
- [Architecture Decision Records](./DECISIONS.md)
