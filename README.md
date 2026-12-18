# M R S Services Platform

Full-stack service catalog, Client ID & PIN portal, automated evidence-based payment verification, and owner operations console powered by React, TypeScript, Express, Gemini AI, and Cloud Firestore.

## Architecture Overview

- `src/` — React + Tailwind CSS SPA (public catalog, tools, client portal, legal pages, and admin dashboard).
- `server.ts` — Express + Vite / production static entry point with HTTPS redirect and Firebase Admin initialization.
- `server/mrs-core/config.ts` — Centralized server-side environment variable reader and origin allowlist resolver.
- `server/mrs-core/index.ts` — Authenticated REST API gateway, rate limiting, CORS origin policy, and ingestion webhooks.
- `server/mrs-core/security/` — `scrypt` password hashing, ephemeral HMAC-SHA256 session tokens, attempt rate limiters, strict host/CORS origin validation (`origin.ts`), and VibeSec HTTP security headers.
- `server/mrs-core/store/` — Cloud Firestore persistence adapter with startup/operation timeouts, `.mrs-data/store.json` local fallback, and `ReplicatedStore` PostgreSQL sync mirror (`supabaseMirror.ts`).
- `server/mrs-core/payments/` — Payment matching, image evidence sanitization (`pHash` / EXIF strip), AI receipt verification, and email transport.
- `lib/supabase/` & `utils/supabase/` — Vite browser `@supabase/ssr` client and Express `@supabase/server` JWKS verification, session refresh middleware, and context/admin clients.
- `collectors/` — Google Apps Script email collector (`gmail-collector.gs`) and provider poller (`poller.mjs`).

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (or `.env.local` for Vite/local overrides — never commit `.env*` files to Git) and add any keys needed.
3. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Verify TypeScript types, verification suite, and production bundle:
   ```bash
   npm run lint
   npx tsx tests/lite6-verification.ts
   npm run build
   ```

## GitHub & Render Deployment

- Keep repositories **private**, enable 2FA, Secret scanning, Push protection, and Dependabot alerts.
- Protect `main`; test changes in a `dev` branch before merging into `main`.
- Configure `render.yaml` (or a Render Web Service with Build Command `npm install && npm run build`, Start Command `npm start`, Health Check Path `/api/health/readiness`).
- Set secrets only in the Render **Environment** tab (never in code or repo files). For durable persistence across Render Free restarts/deploys, provide `FIREBASE_SERVICE_ACCOUNT` (and optionally `SUPABASE_SECRET_KEY` for PostgreSQL mirroring).

## Required & Optional Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Recommended | Server-side Gemini AI key for Camellia & evidence verification |
| `FIREBASE_SERVICE_ACCOUNT` | Recommended (Render) | Firebase Admin JSON (raw or Base64) for persistent Cloud Firestore |
| `MRS_ADMIN_PASSWORD` | Optional | Initial owner admin passcode (or claim via `/admin` setup) |
| `OWNER_EMAIL` | Optional | Owner email used in replies and audit logs |
| `APP_URL` | Optional | Public HTTPS URL used for CORS allowlist, `robots.txt`, and `sitemap.xml` |
| `ALLOWED_ORIGINS` | Optional | Comma-separated list of additional trusted CORS origins |
| `MRS_INGEST_SECRET` | Production webhooks | HMAC-SHA256 secret for `/api/ingest/email`, `/api/ingest/provider`, and cron ticks |
| `MRS_SMS_SIGNING_KEY` | Production webhooks | HMAC-SHA256 secret for `/api/ingest/sms` |
| `MRS_SMS_BEARER_TOKEN` | Optional | Static Bearer token for Android SMS forwarder webhooks |
| `MRS_CRON_SECRET` | Optional | Bearer secret for `/api/cron/tick` |
| `LETTR_API_KEY` / `SMTP_*` / `RESEND_API_KEY` | Optional | Outbound transactional and activation email via Lettr SDK (`lettr`), Lettr SMTP (`smtp.lettr.com`), or fallback providers |
| `GRAVATAR_API_KEY` / `GRAVATAR_PROFILE_SLUG` | Optional | Live Gravatar v3 owner profile sync |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_JWKS_URL` | Optional | Server-side `@supabase/server` cluster probing & JWKS JWT verification |
| `SUPABASE_SECRET_KEY` | Optional | Server-only Supabase secret key enabling automatic PostgreSQL replication & backfill |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` | Optional | Client-side Supabase `@supabase/ssr` connectivity in Admin Console |
