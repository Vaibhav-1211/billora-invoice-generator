# Architecture Decision Records (ADRs)

This document records the key architectural and implementation decisions observed in the BILLORA codebase.

---

## ADR-001: Atomic Per-Year Invoice Numbering via Dedicated `Counter` Collection

- **Status:** Accepted (implemented in [Counter.ts](../backend/src/models/Counter.ts) and [invoiceController.ts](../backend/src/controllers/invoiceController.ts))
- **Context:** Invoices require sequential human-readable identifiers formatted as `INV-YYYY-XXXX`. Computing `count + 1` in application memory risks duplicate keys under concurrent requests or numbering collisions after deletions.
- **Decision:** Maintain a `Counter` document per year (`_id: "invoice-YYYY"`) and increment `seq` atomically with `Counter.findOneAndUpdate(..., { $inc: { seq: 1 } }, { new: true })`. If the counter for a year does not exist yet, scan existing `Invoice` documents matching `^INV-YYYY-\d+$`, seed `maxSeq`, handle duplicate-key race (`11000`), and then increment. Validate the `Invoice` document with a placeholder `'PENDING'` number *before* incrementing so failed validations do not consume sequence numbers.
- **Consequences:**
  - Sequential numbers remain unique across concurrent `POST /api/invoices` calls and survive invoice deletions without number reuse.
  - Gaps in `INV-YYYY-XXXX` can still occur if an invoice is deleted or if `invoice.save()` fails after counter increment (e.g., transient DB error).

---

## ADR-002: Embedded Line-Item & Customer Snapshots in `Invoice`

- **Status:** Accepted (implemented in [Invoice.ts](../backend/src/models/Invoice.ts))
- **Context:** Catalog items (`Item`) can be edited (price/name changed) or deleted over time. Historical invoices must remain accurate financial records of what was billed at the time of issue.
- **Decision:** Embed `customer` (`CustomerSchema`) and `lineItems` (`LineItemSchema` containing `itemId`, `itemName`, `variant`, `basePrice`, `rowTotal`, etc.) directly inside each `Invoice` document rather than normalizing and populating `Item` references at read time.
- **Consequences:**
  - Historical invoices and regenerated PDFs are immutable with respect to catalog edits or deletions.
  - Document size grows linearly with line item count, and reporting across item catalog changes relies on `itemId` rather than live joins.

---

## ADR-003: Dual Client-Side Live Calculation and Server-Authoritative Recomputation

- **Status:** Accepted (implemented in [calculations.ts](../frontend/src/utils/calculations.ts) and [invoiceController.ts](../backend/src/controllers/invoiceController.ts))
- **Context:** Users expect immediate feedback in `NewInvoicePage` as quantities, GST percentages, and discounts change, while the API cannot trust client-submitted totals.
- **Decision:** Compute live row and summary totals in the browser via `calculateLineItemTotals` / `calculateInvoiceTotals`, then discard client totals on `POST /api/invoices` and recompute all line and invoice totals server-side using identical `roundMoney` (`Number.EPSILON`) step-by-step rounding.
- **Consequences:**
  - Zero network latency for live preview while preventing tampered totals from reaching MongoDB.
  - Rounding and tax logic is duplicated between `frontend/src/utils/calculations.ts` and `backend/src/controllers/invoiceController.ts`; both files must stay synchronized when modifying formulas.

---

## ADR-004: Server-Side PDFKit Generation with Embedded Inter TTF Fonts

- **Status:** Accepted (implemented in [generatePDF.ts](../backend/src/utils/generatePDF.ts))
- **Context:** Invoices need consistent multi-page A4 output with Indian Rupee (`₹`) currency symbols, avoiding browser print-dialog inconsistencies. Built-in PDFKit fonts (Helvetica) do not support the `₹` glyph.
- **Decision:** Generate PDFs on the backend using PDFKit with `bufferPages: true` and bundled static `Inter-Regular.ttf` / `Inter-Bold.ttf` fonts (`backend/assets/fonts/`). Stream the output directly to the Express `Response`.
- **Consequences:**
  - Consistent A4 layout, exact `₹` rendering, non-splitting totals/terms blocks, and `Page X of Y` footers across platforms and compiled `dist/` builds.
  - `bufferPages: true` holds rendered pages in memory until `doc.end()` so page numbers can be stamped retroactively.

---

## ADR-005: Vite `/api` Dev Proxy & Port `5001` Default

- **Status:** Accepted (implemented in [vite.config.ts](../frontend/vite.config.ts), [axios.ts](../frontend/src/api/axios.ts), and [backend/.env.example](../backend/.env.example))
- **Context:** On macOS, AirPlay Receiver / Control Center commonly binds to port `5000`, colliding with typical Express defaults. Additionally, keeping frontend API calls relative (`/api`) simplifies local development.
- **Decision:** Configure `backend/.env.example` with `PORT=5001`, set Axios `baseURL` to `'/api'`, and configure Vite's `server.proxy` to forward `/api` to `VITE_API_TARGET || 'http://localhost:5001'`.
- **Consequences:**
  - Smooth local development without macOS port `5000` conflicts or hardcoded backend hosts in frontend source code.
  - Note: [backend/src/index.ts](../backend/src/index.ts) still falls back to `5000` if `.env` is missing, and production deployments must configure a reverse proxy or same-origin `/api` routing (deployment setup is `TBD`).

---

## ADR-006: Line Item Base Price Locked to Catalog Price in UI

- **Status:** Accepted (observed in [LineItemRow.tsx](../frontend/src/components/LineItemRow.tsx))
- **Context:** Line items select products/services from the `Item` catalog.
- **Decision:** Selecting an item in `LineItemRow` automatically sets `basePrice` from the catalog item (`Math.round((item?.basePrice ?? 0) * 100) / 100`) and exposes inputs only for `variant`, `quantity`, `gstPercent`, and `discount` (while the backend API still accepts `basePrice > 0`).
- **Consequences:**
  - Reduces accidental unit-price overrides during invoicing while allowing item prices to be centrally managed under `/items`.
  - Ad-hoc per-invoice unit price overrides are not supported in the UI without editing the catalog item first.
