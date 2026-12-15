# Roadmap

This roadmap tracks BILLORA's verified current baseline and candidate future work. Timelines, priorities, and target releases are `TBD`.

## Current Baseline (`1.0.0`)

Implemented in the current codebase:
- **Item catalog management:** Create, list, view, edit, and delete items with optional `{ label, value }` variants and positive `basePrice`.
- **Invoice builder:** Customer form (`fullName`, `phone`, `email`, `billingAddress`), dynamic line items with variant selection, quantity, per-line GST percentage (`5%`, `12%`, `18%`), and `%` or `₹` discounts with live client-side totals.
- **Server-authoritative persistence:** Server-side input validation, `roundMoney` calculation recomputation, atomic per-year `INV-YYYY-XXXX` numbering via MongoDB `Counter`, and automatic `dueDate` (`invoiceDate + 15 days`).
- **PDF export:** Multi-page A4 PDFKit generation with embedded Inter TTF fonts (`₹` support), non-splitting totals and terms blocks, continuation headers, and `Page X of Y` footers.
- **Dashboard & detail views:** Summary stats cards, invoice history table, invoice detail view, and confirmation modals for destructive actions.

### Explicit Non-Implemented Areas (Current Scope)
- **Authentication & authorization:** None exists; all API routes and UI pages are open.
- **Email delivery:** No email sending or SMTP integration exists.
- **Statutory GST compliance:** No GSTIN fields, HSN/SAC codes, CGST/SGST/IGST splits, or e-invoicing exist; only per-line tax percentage arithmetic (`5%`, `12%`, `18%`) is implemented.

---

## Candidate Improvements (`TBD`)

The items below address gaps directly observed in the repository. Status and schedule for all items are `TBD`.

| Area | Candidate Item | Current Code Gap / Context | Target |
|---|---|---|---|
| Quality & CI | Automated test suite & CI pipeline | No unit, integration, or E2E tests exist (see [Testing & Verification](./TESTING.md)) | `TBD` |
| Quality & DX | Linting & formatting setup | No ESLint or Prettier config exists in `backend/` or `frontend/` | `TBD` |
| API | `GET /api/items/:id` endpoint | `EditItemPage` and `ViewItemPage` currently fetch all `/api/items` and filter client-side | `TBD` |
| API & Security | Authentication & scoped CORS | `backend/src/index.ts` currently uses open `cors()` and has no auth middleware | `TBD` |
| Configuration | Runtime `JURISDICTION_CITY` env var | Currently hardcoded as a constant in `backend/src/utils/generatePDF.ts` | `TBD` |
| Invoices | Invoice editing / status tracking | Invoices are currently write-once (`POST`), readable (`GET`), and deletable (`DELETE`) | `TBD` |
| Invoicing | Shared calculation module | `roundMoney` and line/invoice math are duplicated in `frontend/` and `backend/` | `TBD` |
| Operations | Production deployment & `/api` proxy docs | Production hosting and reverse-proxy routing are `TBD` | `TBD` |
