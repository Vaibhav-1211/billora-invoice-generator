# Design System

BILLORA uses a custom neutral-and-indigo design system built with Tailwind CSS (`^3.3.3`) in [tailwind.config.js](../frontend/tailwind.config.js) and semantic component classes in [index.css](../frontend/src/index.css). The same core palette (`#FFFFFF`, `#F7F7F8`, `#E5E7EB`, `#1F2937`, `#5F6673`, `#4F46E5`) is mirrored in [generatePDF.ts](../backend/src/utils/generatePDF.ts) so exported PDFs visually match the web UI.

---

## Color Tokens

Defined under `theme.extend.colors` in [tailwind.config.js](../frontend/tailwind.config.js):

| Token | Hex / Value | Usage |
|---|---|---|
| `page` | `#F7F7F8` | App background, table header fill, subtle chip fill |
| `surface` | `#FFFFFF` | Cards, sidebar, inputs, secondary buttons, modal |
| `border` | `#E5E7EB` | 1px card borders, dividers, input borders |
| `primary` / `primary-hover` | `#1F2937` / `#111827` | Primary headings, primary buttons, body text |
| `secondary` | `#5F6673` | Labels, subtitles, muted table cells, inactive nav links |
| `accent` / `accent-hover` / `accent-soft` | `#4F46E5` / `#4338CA` / `#EEF2FF` | Active nav state, focus rings, `.invoice-badge` |
| `success` / `success-soft` / `success-border` | `#15803D` / `#ECFDF5` / `#A7F3D0` | Saved invoice status badge, success toast icon |
| `warning` / `warning-soft` / `warning-border` | `#B45309` / `#FFFBEB` / `#FDE68A` | Configured in Tailwind theme (available for future warning states) |
| `danger` / `danger-hover` / `danger-soft` / `danger-border` | `#B91C1C` / `#991B1B` / `#FEF2F2` / `#FECACA` | Delete buttons, error states, confirmation icon badge |

**Elevation:** `shadow-subtle` (`0 1px 2px 0 rgba(17, 24, 39, 0.04)`) applied to `.card`.

---

## Typography & Formatting

- **Font stack:** `'Inter', system-ui, -apple-system, sans-serif` (loaded via Google Fonts in [index.css](../frontend/src/index.css) with weights `400`, `500`, `600`, `700`, `800`).
- **Numeric alignment:** Monetary values, quantities, invoice numbers, and counts use `tabular-nums` so columns align vertically.
- **Currency & dates:** Defined in [format.ts](../frontend/src/utils/format.ts):
  - `formatCurrency(amount)` formats numbers with the `₹` prefix using `en-IN` grouping and fixed 2 decimal places (`₹1,23,456.00`).
  - `formatDate(d, month = 'short')` formats dates with `en-IN` (`DD MMM YYYY` or `DD MMMM YYYY`).

---

## Component Classes (`@layer components`)

Defined in [index.css](../frontend/src/index.css):

| Class | Styling Summary |
|---|---|
| `.page-shell` | `min-h-screen bg-page py-6 px-4 sm:px-6 lg:py-8 lg:px-8` |
| `.card` | `bg-surface rounded-xl border border-border shadow-subtle` |
| `.btn-primary` | Dark `bg-primary` (`#1F2937`) button with white text, focus ring, disabled states |
| `.btn-secondary` | White `bg-surface` bordered button for secondary actions |
| `.btn-sm-secondary` | Compact table/inline secondary button (`px-3 py-1.5 text-xs`) |
| `.btn-danger` | Solid red `bg-danger` (`#B91C1C`) confirmation action button |
| `.btn-sm-danger` | Compact outline danger button with `hover:bg-danger-soft` |
| `.table-head` | Uppercase `text-xs font-medium tracking-wider text-secondary bg-page border-b border-border` |
| `.input-field` | Full-width input with `border-border` and `focus:ring-accent/20 focus:border-accent` |
| `.input-label` | Uppercase `text-xs font-medium text-secondary mb-1.5 tracking-wider` |
| `.invoice-badge` | Monospace-aligned `tabular-nums` pill (`text-accent bg-accent-soft px-2.5 py-1 rounded-md text-xs`) |

---

## Layout & Shared UI Components

```mermaid
flowchart TB
  Shell[App Flex Shell] --> Sidebar[Sidebar 240px Desktop or Drawer]
  Shell --> MobileHeader[Sticky Mobile Header lg:hidden]
  Shell --> Main[Main Content Area lg:ml-240px]
  Main --> PageShell[.page-shell Container]
  PageShell --> PageHeader[PageHeader Title Back Actions]
  PageShell --> Cards[Cards and Overflow-X Tables]
  PageShell --> Modal[ConfirmModal Backdrop]
```

- **Navigation (`Sidebar.tsx`):** Fixed `240px` left sidebar on `lg+` screens; off-canvas drawer (`-translate-x-full` -> `translate-x-0`) on mobile/tablet with backdrop overlay and close button. Houses `BilloraWordmark` SVG, navigation links (`Dashboard` at `/`, `Items` at `/items`), and `BILLORA © 2026` footer.
- **Page Header (`PageHeader.tsx`):** Optional back button (`ArrowLeftIcon`), `h1` title, optional subtitle, and wrap-friendly action slot.
- **Confirmation Modal (`ConfirmModal.tsx`):** Used before deleting an invoice or item; displays `AlertTriangleIcon` inside a soft danger circle, `targetLabel`, Cancel, and `Yes, Delete`.
- **Notifications:** `react-hot-toast` `<Toaster position="top-right" />` styled to match `.card` tokens (`#FFFFFF`, `1px solid #E5E7EB`, `Inter`, `duration: 3500`).

---

## Iconography & Brand Marks

- **Icons ([Icons.tsx](../frontend/src/components/Icons.tsx)):** 16 custom inline SVG icons wrapped in `LineIcon` (`24×24` viewBox, `stroke="currentColor"`, `strokeWidth={1.75}`, `aria-hidden="true"`): `LayoutDashboardIcon`, `PackageIcon`, `PlusIcon`, `DownloadIcon`, `EyeIcon`, `TrashIcon`, `PencilIcon`, `ArrowLeftIcon`, `FileTextIcon`, `UserIcon`, `AlertTriangleIcon`, `InboxIcon`, `XIcon`, `CalculatorIcon`, `CheckIcon`, `MenuIcon`.
- **Brand mark:** `BilloraWordmark` in [Sidebar.tsx](../frontend/src/components/Sidebar.tsx) and the `B` monogram in [favicon.svg](../frontend/public/favicon.svg).
