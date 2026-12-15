# Security Policy

## Supported Versions

Only the current state of the `main` branch (`1.0.0`) is currently maintained.

| Version | Supported |
|---|---|
| `1.0.0` (`main`) | Yes |

---

## Known Security Limitations

By design in the current version, BILLORA is intended for local or trusted-network use and has the following known limitations:

1. **No Authentication or Authorization:** Neither the React frontend nor the Express API implements user accounts, sessions, tokens, or role-based access control. Anyone who can reach the backend can read, create, update, or delete items and invoices.
2. **Open CORS Policy:** [backend/src/index.ts](./backend/src/index.ts) configures `app.use(cors())` with default wildcard settings, allowing cross-origin requests from any origin.
3. **No Built-in Rate Limiting or Security Headers:** Express uses `cors()` and `express.json()` directly without rate limiting, request-size caps beyond Express defaults, or Helmet headers.
4. **Plain HTTP in Local Setup:** TLS/HTTPS termination is not handled by the Express server and must be provided by a reverse proxy if ever exposed outside localhost (production deployment is `TBD`).

Please avoid exposing an unmodified BILLORA instance directly to the public internet.

---

## Reporting a Vulnerability

If you discover a security vulnerability in BILLORA, please report it privately rather than opening a public GitHub issue.

- **Security contact:** `TBD`
- **What to include:** Description of the issue, affected file(s) or endpoint(s), reproduction steps, and potential impact.
- **Response timeline:** `TBD`
