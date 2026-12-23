# M R S Services — Test Plan

**Scope:** Public pages, catalog integrity, forms, Client ID + PIN portal, order/human-checkup workflow, payment evidence review, file uploads, Lettr email transport, SEO/prerender, and security guards.

1. **Build & Type Safety:** Run `npm run build` (`vite build && tsx scripts/prerender.ts`) and `npm run lint` (`tsc --noEmit`).
2. **Backend & Security Integration Suite:** Run `npx tsx tests/lite6-verification.ts` covering all 21 automated scenarios:
   - Scenarios 1–11: Payment evidence verification, pHash duplicate blocking, edited amount & wrong receiver hard stops, prompt-injection resistance, duplicate TrxID 409, atomic concurrency, caps, fraud voiding, retry band, and activation codes.
   - Scenario 12: `scrypt` admin bootstrap, HTTPS/Partitioned cookies, CSRF Origin guard, and 429 brute-force limiter.
   - Scenarios 13–14: Live action engine, order hold/needs-info transitions, persistence, deliverables, and SEO.
   - Scenario 15: Production static routing, pre-rendered HTML 200s, missing-asset 404s, malformed URI 400s, and deep-link SPA fallbacks.
   - Scenario 16: ATS JSON zero-table checks, 5 MB/extension upload validation, 30-day purge, and bidirectional guide mapping.
   - Scenarios 17–18: A-to-Z Work Engine lifecycle, intake resume, exports, timesheet, CRs, guided tasks, binary upload, and sign-off.
   - Scenario 19: `@supabase/server` env resolution, masked secret sanitization, and `ReplicatedStore`.
   - Scenario 20: Lettr SDK & SMTP config guard, retries, idempotency keys, and transactional routes.
   - Scenario 21: Complete A-to-Z human expert checkup gate, rework loop, SHA-256 staleness guard, and audit report.
3. **Prerender & Content Audit:** Scan `dist/` for leftover placeholders, duplicated `1. 1.` step numbering, duplicated rate strings, `/portal` `noindex, nofollow` shell, and private-route exclusion in `sitemap.xml`.
4. **Live Smoke Test:** Restart preview server and verify HTTP `200` on `/`, `/api/health/liveness`, `/api/health/readiness`, `/api/catalog` (22 services), `/services`, `/services/ats-cv-resume`, `/guides`, `/portal`, `/faq`, `/privacy`, `/terms`, and `/refund`.
5. **Manual Owner UAT (Recommended Before Production Publish):** Browser-check responsive layouts at 320px, 390px, 768px, 1024px, 1366px, and 1920px; keyboard tab navigation; test real Lettr email delivery once live domain DNS is verified; confirm payment account numbers and pricing.
