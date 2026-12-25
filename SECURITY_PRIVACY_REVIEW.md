# M R S Services — Security & Privacy Review

**Review Date:** December 24, 2026  
**Scope:** M R S Services web app, Express API, storage layers, and analytics.

## Verified Safeguards

- **Secrets Isolation:** API keys (`GEMINI_API_KEY`, `LETTR_API_KEY`, `SUPABASE_SECRET_KEY`, `FIREBASE_SERVICE_ACCOUNT`, `MRS_ADMIN_PASSWORD`) remain server-side in `process.env` — never hardcoded or exposed in client bundles. Masked placeholder values are sanitized automatically.
- **Firestore Client Lockdown:** `firestore.rules` denies all direct browser read/write (`allow read, write: if false;`); all mutations flow through authenticated Express API routes.
- **Admin & Client Auth:** Owner passcode and client 6-digit PINs both use salted `scrypt` hashing (`scrypt$...`) with constant-time verification (`verifyPin`). Legacy unsalted SHA-256 client PIN hashes authenticate transparently and auto-upgrade to salted `scrypt` on successful login. Sessions use HMAC-SHA256 tokens in `HttpOnly; Secure; SameSite=None; Partitioned` cookies (compatible with embedded preview iframes). First-run admin claim locks automatically once claimed or when `MRS_ADMIN_PASSWORD` is configured.
- **Duplicate Registration & Enumeration Protection:** `POST /api/portal/register` returns HTTP `409` for duplicate email addresses without revealing the existing Client ID.
- **Abuse, Idempotency & Persistence Reliability:** Per-IP rate limiters protect login, registration, order creation, contact, uploads, DNS/AI tools, and webhooks. Origin validation and `x-powered-by` disabling are active. `POST /api/orders` and `POST /api/contact` persist records *before* attempting email dispatch, accept optional validated `idempotencyKey` values to prevent duplicate submissions on retry, and return honest `emailSent`/`emailStatus` results (`sent`, `pending_mailer_config`, or `failed`).
- **HTTP Security Headers:** `Content-Security-Policy` (including `frame-ancestors` and `object-src 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` on HTTPS (`server/mrs-core/security/vibesec.ts`).
- **Payment Integrity:** Screenshots and client text claims never mark payments paid automatically; pHash duplicate blocking, amount/receiver checks, duplicate TrxID `409`, and atomic serialization guard verification.
- **Human Quality Gate:** Server-enforced Stage 6 Human Expert Checkup blocks deliverable release/upload when checkup is missing, rejected, or stale (SHA-256 draft fingerprint check).
- **Private Route Indexing:** `/portal`, `/request`, `/payment`, `/pay`, `/admin` emit `noindex, nofollow` static HTML shells and are excluded from `sitemap.xml` and disallowed in `robots.txt`.
- **Analytics Privacy:** `src/utils/analytics.ts` blocks both camelCase and snake_case PII/identifier keys (`name`, `email`, `phone`, `whatsapp`, `pin`, `password`, `orderId`, `order_id`, `clientId`, `client_id`, `invoiceId`, `invoice_id`, `trxId`, `trx_id`, `description`, `notes`, `fileName`) from GA4 conversion events and supports consent state updates. `RequestOrderPage` no longer sends `order_id` in `generate_lead`.
- **File Uploads:** Server-side 5 MB size cap, extension allowlist, random stored IDs, per-order auth checks on download, and 30-day retention purge.

## Residual Risks & Recommendations

1. **Malware Scanning:** Free-tier hosting does not include ClamAV/AV scanning; rely on strict file-type allowlisting and never execute uploaded files.
2. **Ephemeral Local Fallback:** Without `FIREBASE_SERVICE_ACCOUNT` (or `SUPABASE_SECRET_KEY`), `.mrs-data/store.json` is local to the container filesystem. Configure persistent cloud storage before production traffic.
3. **Uploaded Reference Assets:** Two raw specification/prompt files exist inside `public/assets/aistudio/` (and are copied to `dist/assets/aistudio/` during build). Review whether you want those attachments kept inside `public/` before publishing publicly.
4. **No Legal Advice:** Privacy, Terms, and Refund pages were reviewed for internal consistency only; have applicable jurisdiction/business terms reviewed by the owner before publication.
