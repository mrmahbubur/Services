# Changelog

## 2026-12-24 — Client PIN `scrypt` Migration, Idempotency Guards & Honest Email Feedback
- Upgraded client 6-digit PIN hashing in `server/mrs-core/security/auth.ts` from unsalted SHA-256 to salted `scrypt` (`hashPasswordScrypt`) with constant-time `verifyPin` and automatic `scrypt$` upgrade on login for legacy SHA-256 hashes.
- Removed Client ID disclosure from duplicate-email `409` responses on `POST /api/portal/register`.
- Added validated optional `idempotencyKey` deduplication to `POST /api/orders` and `POST /api/contact`, saved `invoiceId` on newly created orders (with `orderId` lookup fallback on replay), persisted inquiry/order records *before* sending email notices so transient mailer errors cannot lose submissions, and wired honest `emailSent`/`emailStatus` feedback into `src/pages/AboutContactPage.tsx`.
- Hardened `src/utils/analytics.ts` by blocking snake_case identifier keys (`order_id`, `client_id`, `invoice_id`, `invoiceId`, `trx_id`) and removed `order_id` from the `generate_lead` event in `src/pages/RequestOrderPage.tsx`.
- Aligned PIN-hashing descriptions in `server/mrs-core/context7/index.ts`, `src/pages/FAQPage.tsx`, and `scripts/prerender.ts` with salted `scrypt`, and added Scenario 22 to `tests/lite6-verification.ts` (22/22 passing).

## 2026-12-23 — Full Website Audit, Content Repair & Private-Route Hardening
- Removed all bracketed `[ADD YOUR OWN EXPERIENCE HERE]` and `[INSERT YOUR OWN ...]` placeholders from `src/data/guidesData.ts`, `src/pages/GuideDetailPage.tsx`, `src/utils/i18n.ts`, and `scripts/prerender.ts`, replacing them with verifiable operational notes.
- Normalized `S-MRS-06` `rateUSD` (`$15 Fixed`) to eliminate duplicated BDT text, added explicit `fixedPriceUSD` on `S-MRS-13`, `S-MRS-14`, `S-MRS-17`, and `S-MRS-18`, added a safe `fixedPriceUSD ?? minPriceUSD` fallback in `AIConciergeModal.tsx`, and deduplicated identical USD/BDT labels in `scripts/prerender.ts`.
- Fixed duplicated `<ol>` step numbering (`1. 1.`) in prerendered service pages, synced `server/mrs-core/context7/index.ts` to dynamic `CATALOG_SERVICES.length` (22), aligned `/faq` onboarding text with `/portal` self-registration, and updated `CATALOG_LAST_UPDATED_ISO` to `2026-12-23`.
- Added dedicated `noindex, nofollow` prerendered HTML shells for `/portal`, `/request`, `/payment`, `/pay`, and `/admin`, marked `/request*` and `/order/*` `noindex, nofollow` in `RouteSeoManager.tsx`, and added PII key filtering to `trackConversionEvent` in `src/utils/analytics.ts`.
- Added audit and operations documentation (`AUDIT_REPORT.md`, `IMPLEMENTATION_PLAN.md`, `SERVICE_CATALOG.md`, `TEST_PLAN.md`, `TEST_RESULTS.md`, `SECURITY_PRIVACY_REVIEW.md`, `OPERATIONS_GUIDE.md`, `ROLLBACK.md`).

## 2026-12-18 — Lettr Transactional Email SDK & Lettr SMTP Integration
- Installed the official `lettr` Node SDK (`github.com/lettr-com/lettr-node`) and integrated it as the primary transactional email transport in `server/mrs-core/payments/mailer.ts` alongside Lettr SMTP (`smtp.lettr.com:465` TLS / `587` STARTTLS) via Nodemailer.
- Added masked placeholder sanitization (`sanitizeSecretEnv`), retry with exponential backoff (`idempotency_in_progress`, `send_error`, `transmission_failed`, network/4xx transient errors), and `Idempotency-Key` support across signup, order receipt, payment verification & activation codes, PIN reset notices, deliverable notifications, contact inquiries, and Admin outbound replies.
- Added `/api/admin/email/status`, updated `/api/admin/gmail/status` and `/api/admin/gmail/send` to report and dispatch through active Lettr/SMTP transports, and updated `GmailIntegrationConsole` and `.env.example`.

## 2026-12-17 — Supabase SSR, `@supabase/server` & PostgreSQL Dual-Persistence
- Installed `@supabase/ssr` and `@supabase/server` and integrated Express cookie session refresh (`utils/supabase/middleware.ts`, `lib/supabase/*`) with JWKS Bearer/API-key verification.
- Added `ReplicatedStore` (`server/mrs-core/store/supabaseMirror.ts`) to asynchronously mirror store mutations to Supabase PostgreSQL tables (`mrs_orders`, `mrs_clients`, `mrs_invoices`, `mrs_payments`, `mrs_deliverables`, `mrs_audit_logs`, `mrs_store_records`) when `SUPABASE_SECRET_KEY` is configured.
- Upgraded `SUPABASE_SQL_SCHEMA` (v3.0 with indexes, `updated_at` triggers, and strict RLS policies) and enhanced `SupabaseConsole` with live per-table diagnostics, SQL Editor shortcut, and one-click `/api/admin/supabase/sync` backfill.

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
