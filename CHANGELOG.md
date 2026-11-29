# Changelog

## 2026-11-29 — Security & Structure Hardening
- Centralized server environment configuration in `server/mrs-core/config.ts` and documented setup in `README.md` and `.env.example`.
- Added strict API CORS origin validation, production HTTP-to-HTTPS redirect, `Strict-Transport-Security`, and `Content-Security-Policy` headers in `server/mrs-core/security/vibesec.ts` and `server.ts`.
- Added per-IP rate limiting and strict input size bounds on public AI, tool, upload, order, and portal login endpoints, with generic client-facing AI error messages.

## 2026-11-27 — Render Deployment & Firebase Resilience
- Added `render.yaml` Blueprint configuration and updated `package.json` runtime dependencies (`tsx`, Node `>=20`).
- Centralized Base64, Data URI, and `FIREBASE_SERVICE_ACCOUNT` parsing in `server/mrs-core/utils/dataUri.ts`.
- Guarded Firebase Admin singleton initialization and added startup/operation timeouts with automatic local store fallback in `server/mrs-core/store/index.ts`.

## Earlier Milestones
- Implemented `scrypt` admin password bootstrap, rate-limited `/api/admin/login`, ephemeral runtime HMAC-SHA256 session keys, and `HttpOnly; Secure; SameSite=None; Partitioned` session cookies.
- Added Lite 6 evidence payment verification, pHash duplicate blocking, atomic transaction settlement, and full Go-Live / VibeSec / Playwright MCP audit consoles.
