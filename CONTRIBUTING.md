# Contributing to BILLORA

Thank you for your interest in contributing to BILLORA. Please review the guidelines below and our [Security Policy](./SECURITY.md) before opening a pull request.

---

## Local Development Workflow

1. Fork or branch from `main`.
2. Follow [Local Setup & Operations](./docs/SETUP.md) to configure `backend/.env` and install dependencies in both `backend/` and `frontend/`.
3. Make focused, minimal changes scoped to one feature or fix.

---

## Codebase Conventions

- **Strict TypeScript:** Both [backend/tsconfig.json](./backend/tsconfig.json) and [frontend/tsconfig.json](./frontend/tsconfig.json) enable `"strict": true` (frontend also enables `noUnusedLocals` and `noUnusedParameters`).
- **Calculation parity:** Line-item and invoice math (`roundMoney` with `Number.EPSILON`, step-by-step rounding) is implemented in both [frontend/src/utils/calculations.ts](./frontend/src/utils/calculations.ts) and [backend/src/controllers/invoiceController.ts](./backend/src/controllers/invoiceController.ts). Any change to tax, discount, or rounding logic must update both files together.
- **Design system:** Reuse existing Tailwind theme tokens in [tailwind.config.js](./frontend/tailwind.config.js), component classes in [index.css](./frontend/src/index.css), and icons in [Icons.tsx](./frontend/src/components/Icons.tsx) (see [Design System](./docs/DESIGN_SYSTEM.md)).
- **Font licensing:** Bundled Inter fonts in [backend/assets/fonts/](./backend/assets/fonts/) are licensed under SIL OFL 1.1; preserve [LICENSE.txt](./backend/assets/fonts/LICENSE.txt) alongside them.
- **Scope honesty:** Do not document or advertise features that are not implemented (such as authentication, email sending, or statutory GST compliance).

---

## Verification Before Submitting

BILLORA does not yet have an automated test suite or linter configuration (see [Testing & Verification](./docs/TESTING.md)). Before opening a PR, run both builds and verify relevant cases from the manual test matrix:

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

---

## Pull Request Process

1. Ensure `backend` and `frontend` TypeScript/Vite builds succeed cleanly.
2. Update relevant files under `docs/` or `README.md` if routes, schemas, PDF layout, or setup steps change.
3. Fill out the checklist in [.github/PULL_REQUEST_TEMPLATE.md](./.github/PULL_REQUEST_TEMPLATE.md).
4. Never commit `.env` files, `node_modules/`, or `dist/` build artifacts.
