# PDF Generation

Invoice PDFs are generated on demand by `generateInvoicePDF(invoice, res)` in [backend/src/utils/generatePDF.ts](../backend/src/utils/generatePDF.ts) using **PDFKit** (`^0.15.0`) and streamed directly to the HTTP response.

---

## Page Geometry & Fonts

- **Paper size:** `A4` (`595.28 × 841.89` pt)
- **Margins:** `top: 40`, `left: 40`, `right: 40`, `bottom: 56` (`contentWidth = pageWidth - 80`)
- **Pagination threshold:** `contentBottomLimit = pageHeight - 64`
- **Buffered pages:** `bufferPages: true` so total page counts (`Page X of Y`) and continuation headers can be stamped after all body content is laid out.
- **Fonts:** Static TTF files bundled in [backend/assets/fonts/](../backend/assets/fonts/) (`Inter-Regular.ttf` registered as `'Inter'` and `Inter-Bold.ttf` registered as `'Inter-Bold'`), licensed under SIL OFL 1.1 ([LICENSE.txt](../backend/assets/fonts/LICENSE.txt)). Embedding Inter guarantees the `₹` glyph renders reliably without falling back to PDFKit's standard Helvetica (which lacks `₹`).
- **Path resolution:** `path.resolve(__dirname, '../../assets/fonts')`, resolving identically in `ts-node-dev` (`backend/src/utils`) and compiled builds (`backend/dist/utils`).

---

## Layout Flow & Pagination Logic

```mermaid
flowchart TD
  Start[Initialize PDFDocument A4 bufferPages] --> Fonts[Register Inter and Inter-Bold]
  Fonts --> Header[Render INVOICE and BILLORA Header]
  Header --> Details[Render Invoice Details and Billed To]
  Details --> TableHdr[Draw Line Items Table Header]
  TableHdr --> Loop{More line items}
  Loop -->|Yes| Measure[Measure wrapped cell height min 24pt]
  Measure --> OverflowRow{Exceeds contentBottomLimit}
  OverflowRow -->|Yes| NewPageRow[addPage and redraw table header]
  OverflowRow -->|No| DrawRow[Render row cells and divider]
  NewPageRow --> DrawRow
  DrawRow --> Loop
  Loop -->|No| TotalsCheck{Totals box fits on page}
  TotalsCheck -->|No| NewPageTot[addPage at top margin]
  TotalsCheck -->|Yes| DrawTotals[Draw 248x104 Totals Box]
  NewPageTot --> DrawTotals
  DrawTotals --> TermsCheck{Terms block fits on page}
  TermsCheck -->|No| NewPageTerms[addPage at top margin]
  TermsCheck -->|Yes| DrawTerms[Draw Terms and Conditions]
  NewPageTerms --> DrawTerms
  DrawTerms --> Pass[Loop bufferedPageRange for headers and footers]
  Pass --> End[doc.end streams to HTTP response]
```

---

## Section Breakdown

### 1. Header & Metadata
- Top header renders `INVOICE` (24pt bold, left) and `BILLORA` (20pt bold, right) above a `1pt` `#E5E7EB` divider at `y = 82`.
- Two-column metadata section (`y = 98`):
  - **Left (`Invoice Details`, width `225pt`):** `Invoice Number`, `Invoice Date`, and `Due Date` (`en-IN` `DD MMM YYYY`, or `'—'` if missing).
  - **Right (`Billed To`, `x = 295`):** `customer.fullName`, `Phone`, `Email`, and `Address`.
- A horizontal rule is placed at `Math.max(leftY, rightY) + 12` to accommodate multi-line addresses.

### 2. Line Items Table
Seven columns spanning `contentWidth`:

| Column | Width (pt) | Alignment | Content |
|---|---|---|---|
| `Item Name` | `145` | `left` | `item.itemName` |
| `Variant` | `70` | `left` | `item.variant \|\| '—'` |
| `Qty` | `36` | `right` | `String(item.quantity ?? 1)` |
| `Base Price` | `80` | `right` | `₹` formatted (`en-IN`, 2 decimals) |
| `GST%` | `40` | `right` | `${item.gstPercent}%` |
| `Discount` | `58` | `right` | `${discountValue}%` or `₹` formatted |
| `Row Total` | `contentWidth - 429` | `right` | `₹` formatted |

- Each row calculates `maxTextHeight` across all cells (`cellPadX = 6`, `cellPadY = 7`) and sets `rowHeight = Math.max(24, maxTextHeight + 14)`.
- When `cursorY + rowHeight > contentBottomLimit`, a new page is added and `drawTableHeader(margin)` repeats column headers at the top.

### 3. Totals Box (Never Split)
- Right-aligned rounded rectangle (`248 × 104` pt, corner radius `6`, `#F7F7F8` fill, `#E5E7EB` border).
- Checks `totalsBoxY + totalsBoxHeight > contentBottomLimit` before drawing; moves the entire box to a fresh page if it would clip.
- Displays `Subtotal`, `Total Discount` (`- ₹...`), `Total GST` (`+ ₹...`), divider rule, and `GRAND TOTAL`.

### 4. Terms & Conditions
- Checks `termsY + termsHeight > contentBottomLimit` so the block never splits across pages.
- Fixed terms:
  1. `Payment Terms: Payment is due within 15 days of the invoice date.`
  2. `Late Fees: A late fee of 2% per month will be applied to overdue balances.`
- Conditional term:
  3. Included only if `JURISDICTION_CITY` in [generatePDF.ts](../backend/src/utils/generatePDF.ts) is non-empty and not a `[...]` placeholder: `All disputes are subject to <city> jurisdiction only.`

### 5. Page Pass (Continuation Headers & Footers)
Iterates `doc.bufferedPageRange()` with temporary `top = 0, bottom = 0` margins so footers do not trigger implicit PDFKit page breaks:
- **Pages 2+:** Right-aligned `Invoice: <invoiceNumber>` at `y = 18`.
- **Every page:** `0.75pt` divider at `pageHeight - 44`, centered `'Thank you for choosing BILLORA!'`, and right-aligned `'Page X of Y'` at `pageHeight - 34`.

---

## Response Headers & Client Download

- Backend sets `Content-Type: application/pdf` and `Content-Disposition: attachment; filename=invoice-${invoice.invoiceNumber}.pdf`.
- Frontend [downloadPDF](../frontend/src/api/axios.ts) requests `/invoices/${id}/pdf` with `responseType: 'blob'`, creates an object URL, triggers a hidden `<a download>` click, and revokes the object URL.
