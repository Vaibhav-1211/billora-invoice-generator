# Testing & Verification

## Current Testing Posture

**Gap:** BILLORA currently has **no automated test suite** (no unit, integration, or end-to-end test runner, and no test files in `backend/` or `frontend/`). Both [backend/package.json](../backend/package.json) and [frontend/package.json](../frontend/package.json) only define `dev`, `build`, and `start`/`preview` scripts.

Until automated tests are added, verification relies on TypeScript/Vite build checks and manual QA against a running MongoDB instance.

---

## Build & Typecheck Verification

Run from each package directory to verify strict TypeScript compilation (`strict: true` in both `tsconfig.json` files) and production bundling:

```bash
# Backend typecheck & build
cd backend && npm run build

# Frontend typecheck (including noUnusedLocals / noUnusedParameters) & Vite bundle
cd ../frontend && npm run build
```

---

## Manual Test Matrix

Use this matrix to manually verify the behavior implemented across the frontend, Express controllers, Mongoose models, and PDFKit generator.

### 1. Validation Cases

| Area | Test Case | Expected Result | Code Reference |
|---|---|---|---|
| Item Create/Edit | Submit empty `name` or `basePrice <= 0` | Client toast error; API returns `400` (`Item name is required` / `Base price must be greater than 0`) | [AddItemPage.tsx](../frontend/src/pages/AddItemPage.tsx), [itemController.ts](../backend/src/controllers/itemController.ts) |
| Item Variants | Add variant with missing `label` or `value` | Partial/blank variant pair is stripped on save; non-array `variants` returns `400` | [itemController.ts](../backend/src/controllers/itemController.ts) |
| Customer Fields | Submit invoice with blank customer field | Toast error `"Please fill all customer details"`; API returns `400` | [NewInvoicePage.tsx](../frontend/src/pages/NewInvoicePage.tsx), [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |
| Customer Contact | Invalid email (missing `@`/domain) or phone (< 7 or > 15 digits) | Client toast error; API returns `400` (`Invalid email address` / `Invalid phone number`) | [calculations.ts](../frontend/src/utils/calculations.ts), [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |
| Line Items | Submit 0 line items, unselected item, `qty <= 0`, or invalid `gstPercent` | Client blocks submission; direct API `POST` returns `400` | [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |
| Discounts | Negative discount, `percent > 100`, or `absolute > basePrice * quantity` | Client toast error; API returns `400` without incrementing `Counter` | [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |
| Invalid IDs | Request `/api/items/bad-id` or `/api/invoices/bad-id` | API returns `400` (`Invalid item ID` / `Invalid invoice ID`) | [itemController.ts](../backend/src/controllers/itemController.ts), [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |

### 2. Decimal Rounding & Calculation Consistency

| Test Case | Input Example | Expected Behavior | Code Reference |
|---|---|---|---|
| Half-up EPSILON rounding | `basePrice = 99.99`, `qty = 3`, `18%` GST, `10%` discount | `baseAmount = 299.97`, `discountAmount = 30.00`, `taxableAmount = 269.97`, `gstAmount = 48.59`, `rowTotal = 318.56` | [calculations.ts](../frontend/src/utils/calculations.ts), [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |
| Client vs. Server parity | Live UI summary vs. `POST /api/invoices` JSON & saved PDF | `subtotal`, `totalDiscount`, `totalGST`, and `grandTotal` match across UI, API response, and PDF | [NewInvoicePage.tsx](../frontend/src/pages/NewInvoicePage.tsx), [invoiceController.ts](../backend/src/controllers/invoiceController.ts) |
| Currency formatting | Amounts `>= 100000` (e.g., `150000`) | Formats in `en-IN` grouping with 2 decimals (`₹1,50,000.00`) | [format.ts](../frontend/src/utils/format.ts), [generatePDF.ts](../backend/src/utils/generatePDF.ts) |

### 3. Snapshot Immutability & Sequential Numbering

| Test Case | Steps | Expected Behavior |
|---|---|---|
| Price/name mutation isolation | Create item at `₹500` -> create invoice -> edit item price to `₹800` -> view invoice & download PDF | Existing invoice still displays original `name` and `₹500.00` `basePrice` |
| Catalog item deletion isolation | Delete an item referenced by a saved invoice -> open `/invoice/:id` and download PDF | Invoice remains intact and PDF downloads without error |
| Sequential `INV-YYYY-XXXX` numbering | Create multiple invoices in sequence; delete an earlier invoice; create another | Numbers increment monotonically (`INV-2026-0001`, `0002`, ...) and deleted numbers are not reused |
| Due date hook | Save invoice and inspect `/invoice/:id` | `dueDate` equals `invoiceDate + 15 days` |

### 4. Multi-Page PDF Layout

| Test Case | Steps | Expected Behavior |
|---|---|---|
| Single-page vs. multi-page overflow | Create invoice with 20+ line items (or long wrapped item names/addresses) and download PDF | Table rows paginate cleanly before `pageHeight - 64`; table header repeats on pages `2+` |
| Continuation headers & footers | Inspect pages 1..N of a multi-page PDF | Pages `2+` show `Invoice: INV-YYYY-XXXX` top-right; every page shows footer `Thank you for choosing BILLORA!` and accurate `Page X of Y` |
| Totals box & terms integrity | Adjust row count so totals box or terms sit near page bottom | Totals box (`248×104`) and Terms & Conditions move intact to the next page rather than splitting |
| `₹` glyph rendering | Inspect currency cells across PDF | `₹` renders cleanly using embedded `Inter-Regular.ttf` / `Inter-Bold.ttf` |

### 5. Responsive UI Checks

| Viewport | Checkpoints | Expected Behavior |
|---|---|---|
| Mobile (`< 1024px`) | Sidebar, header, forms, tables | Sidebar collapses off-canvas; sticky top header with `MenuIcon` opens slide-over drawer with backdrop; tables scroll horizontally (`overflow-x-auto`) without breaking page layout |
| Desktop (`>= 1024px`) | Sidebar, stats cards, invoice builder | Fixed `240px` sidebar (`lg:ml-[240px]`); dashboard stats render up to 4 columns (`xl:grid-cols-4`); summary & action buttons align side-by-side (`md:flex-row`) |

---

## Recommended Automated Test Setup (Not Yet Implemented)

1. **Backend unit & API integration tests (`Vitest` + `Supertest` + `mongodb-memory-server`):**
   - Unit-test `roundMoney`, `isValidPhone`, and `getNextInvoiceNumber` concurrency behavior.
   - Integration-test `/api/items` and `/api/invoices` validation paths, server-side calculation overrides, snapshot isolation, and PDF response headers/non-empty buffer output.
   - Refactor [backend/src/index.ts](../backend/src/index.ts) so `app` creation is separated from `mongoose.connect()` / `app.listen()` for clean test imports.
2. **Frontend unit & component tests (`Vitest` + `@testing-library/react`):**
   - Unit-test `calculateLineItemTotals`, `calculateInvoiceTotals`, `isValidEmail`, `isValidPhone`, and `formatCurrency` in [frontend/src/utils/](../frontend/src/utils/).
   - Component-test `LineItemRow`, `ConfirmModal`, and `NewInvoicePage` validation/live-total updates with mocked `axios` calls.
3. **End-to-end smoke tests (`Playwright`):**
   - Automate item creation -> invoice creation -> PDF download verification -> dashboard deletion across desktop and mobile viewports.
