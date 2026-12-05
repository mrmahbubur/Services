# Changelog

## 2026-12-05 — Google Tag & Analytics Integration
- Installed Google Tag (`GTM-5QRH2ZQK`) immediately after `<head>` in `index.html` and configured Google Analytics measurement ID (`G-1JQB5TPQJD`).
- Updated `Content-Security-Policy` in `server/mrs-core/security/vibesec.ts` to permit Google Tag Manager and Google Analytics requests while maintaining strict framing and script controls.
- Aligned Playwright MCP (`MCP-06`) and E2E security header checks with CSP `frame-ancestors` and disabled `X-Powered-By` headers.

## 2026-11-30 — Strict Origin & Host Header Hardening
- Extracted host, origin, and CORS validation into `server/mrs-core/security/origin.ts` (`sanitizeHostHeader`, `sanitizeOriginHeader`, `resolveTrustedRequestHost`, `validateCorsOriginRequest`, `isSameOriginRequest`).
- Added `ALLOWED_ORIGINS` support, `X-Requested-With` CORS preflight allowance, disabled `x-powered-by`, and expanded verification tests against `X-Forwarded-Host` spoofing and credentialed `Origin` bypasses.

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
