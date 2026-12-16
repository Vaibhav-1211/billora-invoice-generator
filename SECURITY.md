# Security Policy

## Supported Versions

Only the current state of the `main` branch (`1.0.0`) is currently maintained.

| Version | Supported |
|---|---|
| `1.0.0` (`main`) | Yes |

---

## Authentication & CORS Posture

- **Shared-password login (production & opt-in dev):** In production (`NODE_ENV=production`), BILLORA requires `APP_PASSWORD`, `AUTH_SECRET` (minimum 32 characters), and `CORS_ORIGIN`, refusing to start if any are missing or invalid. Every `/api` route except `POST /api/auth/login` requires an `Authorization: Bearer <token>` header signed with HMAC-SHA256 (`12h` expiry).
- **Login rate limiting:** `POST /api/auth/login` uses constant-time password comparison and an in-memory rate limiter (5 attempts per 15 minutes per IP).
- **Production CORS restriction:** In production, Express restricts browser origins strictly to `CORS_ORIGIN` (allowing `Content-Type` and `Authorization` headers) and rejects mismatched `Origin` headers. In development (`NODE_ENV !== 'production'`), CORS stays permissive and auth stays off unless `APP_PASSWORD` and `AUTH_SECRET` are set.

---

## Known Security Limitations

1. **Single Shared Password (No User Accounts):** BILLORA has no user accounts, multi-user roles, or per-user audit trails—anyone with `APP_PASSWORD` shares full read/write access to all items and invoices.
2. **In-Memory Rate Limiter:** Login rate limiting is stored in process memory (`backend/src/routes/authRoutes.ts`), so counts reset on server restart and do not share state across multiple backend instances.
3. **No Built-in Helmet / Security Headers:** Express uses `cors()` and `express.json()` without extra response-hardening middleware.
4. **Local Development Defaults:** When `NODE_ENV !== 'production'` and `APP_PASSWORD` / `AUTH_SECRET` are unset, all `/api` endpoints and CORS are open for local convenience.
5. **Public Demo Hint (`VITE_DEMO_PASSWORD`):** When `VITE_DEMO_PASSWORD` is configured for a demo deployment, the demo password shown on the login screen is intentionally public.

---

## Reporting a Vulnerability

If you discover a security vulnerability in BILLORA, please report it privately rather than opening a public GitHub issue.

- **Security contact:** `TBD`
- **What to include:** Description of the issue, affected file(s) or endpoint(s), reproduction steps, and potential impact.
- **Response timeline:** `TBD`
