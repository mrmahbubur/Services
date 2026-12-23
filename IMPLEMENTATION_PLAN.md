# M R S Services — Implementation Plan & Status

**Updated:** December 23, 2026  
**Scope:** Existing M R S Services platform (`https://mrs-services.ai.studio/`).

## Completed Stages (Local / Preview Only)

1. **Stage A — Inspect & Baseline**
   - Mapped routes (`src/App.tsx`), frontend/backend catalogs (`src/data/servicesData.ts`, `server/mrs-core/orders/catalog.ts`), static routing (`server/mrs-core/staticRouting.ts`), security headers (`server/mrs-core/security/vibesec.ts`), and persistence (`FirestoreStore` / `FileStore` / `ReplicatedStore`).
   - Reconciled service counts (`18 + 3 + 1 = 22`).
2. **Stage B — Content, Catalog & Formatting Repair**
   - Removed all `[ADD YOUR OWN EXPERIENCE HERE]` and `[INSERT YOUR OWN ...]` placeholders from `src/data/guidesData.ts`, `src/pages/GuideDetailPage.tsx`, `src/utils/i18n.ts`, and `scripts/prerender.ts`.
   - Normalized `S-MRS-06` `rateUSD` (`$15 Fixed`) and populated `fixedPriceUSD` on `S-MRS-13`, `S-MRS-14`, `S-MRS-17`, and `S-MRS-18`.
   - Added safe `fixedPriceUSD ?? minPriceUSD` fallback in `src/components/AIConciergeModal.tsx`.
   - Fixed duplicated `<ol>` step numbering (`1. 1.`) and duplicated rate labels in `scripts/prerender.ts`.
   - Synced dynamic service count in `server/mrs-core/context7/index.ts`.
   - Updated FAQ onboarding copy in `src/pages/FAQPage.tsx` to match real `/portal` registration.
3. **Stage C — SEO, Private Route Isolation & Privacy Hardening**
   - Added dedicated `noindex, nofollow` prerendered HTML shells for `/portal`, `/request`, `/payment`, `/pay`, and `/admin` in `scripts/prerender.ts`.
   - Marked `/request*` and `/order/*` as `noindex, nofollow` in `src/components/RouteSeoManager.tsx`.
   - Added blocked-PII key filtering in `src/utils/analytics.ts`.
4. **Stage D — Verification**
   - Executed `npm run build` (Vite + prerender), `npm run lint` (`tsc --noEmit`), `npx tsx tests/lite6-verification.ts` (21/21 pass), `dist/` cleanliness scan, dev server restart, and live HTTP 200 smoke checks.

## Pending Owner-Gated Items (Do Not Execute Without Approval)

- Confirm owner decisions listed in `AUDIT_REPORT.md` §6 (prices, payment destinations, bio claims, refund terms, crypto toggle).
- Optionally plan salted `scrypt` migration for client PIN hashes alongside existing `scrypt` admin password hashing.
- Configure `LETTR_API_KEY` (verified live domain), `FIREBASE_SERVICE_ACCOUNT`, and `MRS_ADMIN_PASSWORD` in production secrets if moving beyond preview.
- Explicit owner approval prior to publishing or deploying to production.
