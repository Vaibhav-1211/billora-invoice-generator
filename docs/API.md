# API Reference

All API endpoints are served by the Express application in [backend/src/index.ts](../backend/src/index.ts).

- **Development URL (via Vite proxy):** `/api/...` proxied to `http://localhost:5001` (configurable with `VITE_API_TARGET`).
- **Direct backend default:** `http://localhost:5001` when using `backend/.env.example` (falls back to port `5000` if `PORT` is unset).
- **Authentication:** In production (`NODE_ENV=production`), every `/api/*` endpoint except `POST /api/auth/login` requires `Authorization: Bearer <token>`. In development (`NODE_ENV !== 'production'`), auth is off unless both `APP_PASSWORD` and `AUTH_SECRET` are set.
- **CORS:** Restricted to `CORS_ORIGIN` in production (allowing `Content-Type` and `Authorization`); open in development.

---

## Health Checks

### `GET /health`

Unauthenticated readiness/health check (used by Render).

**Response `200 OK`**

```json
{
  "status": "ok"
}
```

### `GET /`

Verifies that the Express server is running (unauthenticated).

**Response `200 OK`**

```json
{
  "message": "BILLORA API running"
}
```

---

## Authentication API

Defined in [authRoutes.ts](../backend/src/routes/authRoutes.ts) and [authMiddleware.ts](../backend/src/middleware/authMiddleware.ts).

### `POST /api/auth/login`

Validates the shared `APP_PASSWORD` using constant-time comparison and returns a 12-hour HMAC-SHA256 Bearer token. Rate-limited to 5 attempts per 15 minutes per IP.

**Request Body**

```json
{
  "password": "<APP_PASSWORD>"
}
```

**Responses**
- `200 OK` — `{ "token": "<jwt>", "expiresIn": 43200 }`
- `401 Unauthorized` — `{ "error": "Invalid credentials" }`
- `429 Too Many Requests` — `{ "error": "Too many login attempts. Please try again later." }` (includes `Retry-After` header)

---

## Items API

Defined in [itemRoutes.ts](../backend/src/routes/itemRoutes.ts) and implemented in [itemController.ts](../backend/src/controllers/itemController.ts).

> Note: There is no `GET /api/items/:id` endpoint. Single-item pages on the frontend fetch `/api/items` and match `_id` client-side.

### `GET /api/items`

Returns all catalog items sorted by `createdAt` descending (newest first).

**Response `200 OK`**

```json
[
  {
    "_id": "660f1a2b3c4d5e6f7a8b9c0d",
    "name": "Web Design Package",
    "description": "Responsive marketing site",
    "variants": [
      {
        "_id": "660f1a2b3c4d5e6f7a8b9c0e",
        "label": "Tier",
        "value": "Standard"
      }
    ],
    "basePrice": 15000,
    "createdAt": "2026-01-15T10:30:00.000Z",
    "__v": 0
  }
]
```

**Error `500 Internal Server Error`**

```json
{ "error": "Failed to fetch items" }
```

---

### `POST /api/items`

Creates a new catalog item.

**Request Body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | `string` | Yes | Non-empty after `.trim()` |
| `basePrice` | `number` | Yes | Finite number `> 0`; rounded to 2 decimal places |
| `description` | `string` | No | Trimmed; defaults to `""` |
| `variants` | `Array<{ label: string, value: string }>` | No | Must be an array if provided; entries missing a non-empty `label` or `value` after `.trim()` are ignored |

**Example**

```bash
curl -X POST http://localhost:5001/api/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Consulting Hour",
    "description": "Architecture review",
    "basePrice": 2500,
    "variants": [{ "label": "Mode", "value": "Remote" }]
  }'
```

**Responses**
- `201 Created` — Returns the created `Item` document.
- `400 Bad Request` — Validation error (`"Item name is required"`, `"Base price is required"`, `"Base price must be greater than 0"`, `"Variants must be an array"`).
- `500 Internal Server Error` — `{ "error": "Failed to create item" }`

---

### `PUT /api/items/:id`

Replaces validated fields on an existing catalog item (`runValidators: true`, returns updated document).

**Path Parameters**
- `id` — MongoDB `ObjectId` string.

**Request Body**
Same validation rules as `POST /api/items`.

**Responses**
- `200 OK` — Returns the updated `Item` document.
- `400 Bad Request` — `{ "error": "Invalid item ID" }` or payload validation error.
- `404 Not Found` — `{ "error": "Item not found" }`
- `500 Internal Server Error` — `{ "error": "Failed to update item" }`

---

### `DELETE /api/items/:id`

Deletes a catalog item by ID. Historical invoices that snapshotted this item remain intact.

**Responses**
- `200 OK` — `{ "message": "Item deleted successfully" }`
- `400 Bad Request` — `{ "error": "Invalid item ID" }`
- `404 Not Found` — `{ "error": "Item not found" }`
- `500 Internal Server Error` — `{ "error": "Failed to delete item" }`

---

## Invoices API

Defined in [invoiceRoutes.ts](../backend/src/routes/invoiceRoutes.ts) and implemented in [invoiceController.ts](../backend/src/controllers/invoiceController.ts).

### `GET /api/invoices`

Returns invoice summaries sorted by `createdAt` descending. Only summary fields are projected.

**Response `200 OK`**

```json
[
  {
    "_id": "660f2b3c4d5e6f7a8b9c0d1e",
    "invoiceNumber": "INV-2026-0001",
    "invoiceDate": "2026-01-15T10:35:00.000Z",
    "customer": {
      "fullName": "Aarav Sharma"
    },
    "grandTotal": 17700,
    "createdAt": "2026-01-15T10:35:00.000Z"
  }
]
```

**Error `500 Internal Server Error`**

```json
{ "error": "Failed to fetch invoices" }
```

---

### `GET /api/invoices/:id`

Returns the complete `Invoice` document, including `dueDate`, full `customer` object, all `lineItems`, and calculated totals.

**Responses**
- `200 OK` — Full `Invoice` JSON document.
- `400 Bad Request` — `{ "error": "Invalid invoice ID" }`
- `404 Not Found` — `{ "error": "Invoice not found" }`
- `500 Internal Server Error` — `{ "error": "Failed to fetch invoice" }`

---

### `POST /api/invoices`

Validates customer and line items, recomputes all monetary totals server-side, assigns the next atomic per-year `invoiceNumber` (`INV-YYYY-XXXX`), sets `dueDate` to `invoiceDate + 15 days` via Mongoose pre-save hook, and saves the invoice.

**Request Body**

| Field | Type | Required | Rules |
|---|---|---|---|
| `customer.fullName` | `string` | Yes | Non-empty after `.trim()` |
| `customer.phone` | `string` | Yes | Matches `/^[+\d][\d\s()-]{6,19}$/` and contains 7–15 digits |
| `customer.email` | `string` | Yes | Matches `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` |
| `customer.billingAddress` | `string` | Yes | Non-empty after `.trim()` |
| `lineItems` | `Array<LineItemInput>` | Yes | Non-empty array |

**`LineItemInput` fields:**

| Field | Type | Required | Rules |
|---|---|---|---|
| `itemId` | `string` | Yes | Valid MongoDB `ObjectId` |
| `itemName` | `string` | Yes | Non-empty after `.trim()` |
| `variant` | `string` | No | Trimmed; defaults to `""` |
| `quantity` | `number` | Yes | Finite number `> 0` |
| `basePrice` | `number` | Yes | Finite number `> 0`; rounded to 2 decimal places |
| `gstPercent` | `5 \| 12 \| 18` | Yes | Must be `5`, `12`, or `18` |
| `discountType` | `'percent' \| 'absolute'` | Yes | Must be `'percent'` or `'absolute'` |
| `discountValue` | `number` | No | Defaults to `0`; finite `>= 0`; if `'percent'`, `<= 100`; computed discount cannot exceed `basePrice * quantity` |

> Any client-supplied `rowTotal`, `subtotal`, `totalDiscount`, `totalGST`, `grandTotal`, or `invoiceNumber` fields are ignored/overwritten by the server.

**Server Calculation Rules (with half-up EPSILON rounding to 2 decimals at each step)**

1. `baseAmount = roundMoney(basePrice * quantity)`
2. `discountAmount = discountType === 'percent' ? roundMoney((baseAmount * discountValue) / 100) : roundMoney(discountValue)`
3. `taxableAmount = roundMoney(baseAmount - discountAmount)`
4. `gstAmount = roundMoney((taxableAmount * gstPercent) / 100)`
5. `rowTotal = roundMoney(taxableAmount + gstAmount)`
6. `subtotal = Σ baseAmount`, `totalDiscount = Σ discountAmount`, `totalGST = Σ gstAmount`
7. `grandTotal = roundMoney(subtotal - totalDiscount + totalGST)`

**Example**

```bash
curl -X POST http://localhost:5001/api/invoices \
  -H "Content-Type: application/json" \
  -d '{
    "customer": {
      "fullName": "Aarav Sharma",
      "phone": "+91 9876543210",
      "email": "aarav@example.com",
      "billingAddress": "42 MG Road, Bengaluru 560001"
    },
    "lineItems": [
      {
        "itemId": "660f1a2b3c4d5e6f7a8b9c0d",
        "itemName": "Web Design Package",
        "variant": "Standard",
        "quantity": 1,
        "basePrice": 15000,
        "gstPercent": 18,
        "discountType": "percent",
        "discountValue": 0
      }
    ]
  }'
```

**Responses**
- `201 Created` — Returns the saved `Invoice` document.
- `400 Bad Request` — Descriptive validation error (e.g., `"Invalid email address"`, `"Line item 1: GST percent must be 5, 12, or 18"`, `"Line item 1: discount cannot exceed row amount"`).
- `500 Internal Server Error` — `{ "error": "Failed to create invoice" }`

---

### `GET /api/invoices/:id/pdf`

Generates and streams a formatted A4 PDF for the specified invoice.

**Response Headers (`200 OK`)**
- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename=invoice-<invoiceNumber>.pdf`

**Error Responses**
- `400 Bad Request` — `{ "error": "Invalid invoice ID" }`
- `404 Not Found` — `{ "error": "Invoice not found" }`
- `500 Internal Server Error` — `{ "error": "Failed to generate PDF" }`

---

### `DELETE /api/invoices/:id`

Deletes an invoice document by ID. Does not decrement the `Counter` sequence for that year.

**Responses**
- `200 OK` — `{ "message": "Invoice deleted successfully" }`
- `400 Bad Request` — `{ "error": "Invalid invoice ID" }`
- `404 Not Found` — `{ "error": "Invoice not found" }`
- `500 Internal Server Error` — `{ "error": "Failed to delete invoice" }`
