# Data Model

BILLORA persists data in MongoDB using three Mongoose models in [backend/src/models/](../backend/src/models/): `Item`, `Invoice`, and `Counter`.

## Entity Relationship Diagram

```mermaid
erDiagram
  ITEM ||--o{ LINE_ITEM : referenced_by
  INVOICE ||--|{ LINE_ITEM : embeds
  INVOICE ||--|| CUSTOMER : embeds
  COUNTER ||--o{ INVOICE : sequences_per_year

  ITEM {
    ObjectId _id PK
    string name
    string description
    number basePrice
    date createdAt
  }

  INVOICE {
    ObjectId _id PK
    string invoiceNumber UK
    date invoiceDate
    date dueDate
    number subtotal
    number totalDiscount
    number totalGST
    number grandTotal
    date createdAt
  }

  CUSTOMER {
    string fullName
    string phone
    string email
    string billingAddress
  }

  LINE_ITEM {
    ObjectId itemId FK
    string itemName
    string variant
    number quantity
    number basePrice
    number gstPercent
    string discountType
    number discountValue
    number rowTotal
  }

  COUNTER {
    string _id PK
    number seq
  }
```

---

## Collections & Schemas

### 1. `Item` ([Item.ts](../backend/src/models/Item.ts))

Stores products or services available for selection when building an invoice.

| Field | Mongoose Type | Constraints / Defaults | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | Auto-generated | Primary key |
| `name` | `String` | `required: true`, `trim: true` | Item or service title |
| `description` | `String` | `trim: true` | Optional description; controller defaults to `""` |
| `variants` | `[VariantSchema]` | `default: []` | Embedded `{ label, value }` pairs |
| `basePrice` | `Number` | `required: true`, `min: 0` | Controller enforces strictly `> 0` |
| `createdAt` | `Date` | `default: Date.now` | Used for descending sort in `GET /api/items` |

#### Embedded `VariantSchema`

| Field | Mongoose Type | Notes |
|---|---|---|
| `label` | `String` | e.g., `Size`, `Tier` |
| `value` | `String` | e.g., `Standard`, `Large` |

> Mongoose assigns an `_id` to each embedded `VariantSchema` subdocument by default because `_id: false` is not specified.

---

### 2. `Invoice` ([Invoice.ts](../backend/src/models/Invoice.ts))

Stores finalized invoices with embedded customer details and snapshotted line items.

| Field | Mongoose Type | Constraints / Defaults | Notes |
|---|---|---|---|
| `_id` | `ObjectId` | Auto-generated | Primary key |
| `invoiceNumber` | `String` | `unique: true`, `required: true` | Formatted `INV-YYYY-XXXX` |
| `invoiceDate` | `Date` | `default: Date.now` | Creation timestamp |
| `dueDate` | `Date` | Set via `pre('save')` hook | Defaults to `invoiceDate + 15 days` when omitted |
| `customer` | `CustomerSchema` | `required: true` | Embedded customer snapshot |
| `lineItems` | `[LineItemSchema]` | `default: []` | Embedded line item snapshots |
| `subtotal` | `Number` | — | Sum of `basePrice * quantity` across rows |
| `totalDiscount` | `Number` | — | Sum of computed row discounts |
| `totalGST` | `Number` | — | Sum of computed row GST amounts |
| `grandTotal` | `Number` | — | `subtotal - totalDiscount + totalGST` |
| `createdAt` | `Date` | `default: Date.now` | Used for descending sort in `GET /api/invoices` |

#### Embedded `CustomerSchema`

| Field | Mongoose Type | Constraints |
|---|---|---|
| `fullName` | `String` | `required: true` |
| `phone` | `String` | `required: true` |
| `email` | `String` | `required: true` |
| `billingAddress` | `String` | `required: true` |

#### Embedded `LineItemSchema`

| Field | Mongoose Type | Constraints / Defaults | Notes |
|---|---|---|---|
| `itemId` | `ObjectId` | `ref: 'Item'` | Reference to catalog item at time of creation (not populated on read) |
| `itemName` | `String` | — | Snapshot of item name |
| `variant` | `String` | — | Selected variant `value` or `""` |
| `quantity` | `Number` | — | Quantity (`> 0` enforced by controller) |
| `basePrice` | `Number` | — | Snapshot of unit base price (`> 0` enforced by controller) |
| `gstPercent` | `Number` | `enum: [5, 12, 18]` | Tax percentage applied after discount |
| `discountType` | `String` | `enum: ['percent', 'absolute']` | Discount mode |
| `discountValue` | `Number` | `default: 0` | Percentage (`0–100`) or rupee amount |
| `rowTotal` | `Number` | — | `(basePrice * quantity - discountAmount) * (1 + gstPercent / 100)` |

#### Hooks

- `InvoiceSchema.pre('save')`: If `this.dueDate` is falsy, clones `this.invoiceDate` and adds 15 calendar days (`due.setDate(due.getDate() + 15)`).

---

### 3. `Counter` ([Counter.ts](../backend/src/models/Counter.ts))

Tracks atomic per-year invoice sequence numbers.

| Field | Mongoose Type | Constraints / Defaults | Notes |
|---|---|---|---|
| `_id` | `String` | `required: true` | Format `invoice-YYYY` (e.g., `invoice-2026`) |
| `seq` | `Number` | `required: true`, `default: 0` | Atomically incremented via `$inc: { seq: 1 }` |

---

## Snapshot & Concurrency Semantics

1. **Snapshot immutability:** `Invoice.lineItems` embeds `itemName`, `variant`, and `basePrice` directly rather than populating from `Item` on read. Editing or deleting an `Item` later never alters existing invoices.
2. **Per-year counter bootstrap:** If `Counter` has no `invoice-YYYY` document yet, `getNextInvoiceNumber` scans existing `Invoice` records matching `^INV-YYYY-\d+$` to seed `maxSeq`, handles concurrent initialization races by ignoring MongoDB duplicate-key error `11000`, and then atomically increments `seq`.
3. **Deleted invoices do not reuse numbers:** `DELETE /api/invoices/:id` deletes only the `Invoice` document; `Counter.seq` is never decremented, preserving monotonic invoice numbers.
4. **Database indexes:** Beyond MongoDB's default `_id` indexes, the only explicit schema index is `unique: true` on `Invoice.invoiceNumber`.
