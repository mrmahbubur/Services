# M R S Services — Audit Report

**Project:** M R S Services (`https://mrs-services.ai.studio/`)  
**Audit Date:** December 23, 2026  
**Scope:** Existing M R S Services codebase only (no unrelated projects modified).  
**Publishing Status:** Local/preview updates only — production was **not** deployed or modified.

## 1. Architecture & Stack Baseline

- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS 4, React Router 7 (`src/`)
- **Backend:** Express 4 (`server.ts`, `server/mrs-core/`), mounting Vite middleware in development and `installProductionStaticRouting` (`dist/`) in production
- **Data Persistence:** Cloud Firestore (`firebase-admin`) when configured, durable local atomic JSON fallback (`.mrs-data/store.json`), and optional PostgreSQL replication mirror via `@supabase/server` (`ReplicatedStore`)
- **Email Transport:** Official `lettr` Node SDK (`server/mrs-core/payments/mailer.ts`) with Lettr SMTP (`smtp.lettr.com`) and fallback handling when `LETTR_API_KEY` is configured
- **Build & Checks:** `npm run build` (`vite build && tsx scripts/prerender.ts`), `npm run lint` (`tsc --noEmit`), `npx tsx tests/lite6-verification.ts` (21/21 passing)

## 2. Route Inventory

| Route | Purpose | Indexing | Status |
|---|---|---|---|
| `/` | Homepage | `index, follow` | Active (prerendered) |
| `/services`, `/services/category/:slug` | Service catalog & 3 category views | `index, follow` | Active (prerendered) |
| `/services/:slug` (and legacy `/services/:serviceId`) | Service detail pages | Slug indexed; ID `noindex, follow` | Active (prerendered) |
| `/s/:serviceId`, `/order/:serviceId` | Short links & direct order redirects | `noindex, nofollow` | Active (SPA) |
| `/guides`, `/guides/:slug` | 5 technical guides & checklists | `index, follow` | Active (prerendered) |
| `/iptv`, `/iptv/guides` | IPTV VIP Pass plans & player setup | `index, follow` | Active (prerendered) |
| `/tools`, `/free-tools` | Free client utilities (ATS, DNS, proofreader) | `index, follow` | Active (prerendered) |
| `/about`, `/contact` | Owner profile & contact inquiry form | `/about` indexed; `/contact` `noindex, follow` | Active (prerendered) |
| `/faq`, `/status`, `/disclosure` | FAQ, operational health, sponsor disclosure | `index, follow` | Active (prerendered) |
| `/legal`, `/terms`, `/privacy`, `/refund`, `/acceptable-use`, `/content-policy`, `/iptv-terms` | Policy & legal documentation | `index, follow` | Active (prerendered) |
| `/request`, `/request/:id` | Service order / quote intake form | `noindex, nofollow` | Active (prerendered shell) |
| `/payment`, `/payment/:orderId`, `/pay`, `/pay/:invoiceId` | Payment instructions & evidence submission | `noindex, nofollow` | Active (prerendered shell) |
| `/portal` | Authenticated Client ID + PIN portal | `noindex, nofollow` | Active (prerendered shell) |
| `/admin`, `/admin/payments`, `/admin/auto-verify` | Owner-only operations console | `noindex, nofollow` | Active (prerendered shell) |

## 3. Service Count Reconciliation

The combined catalog contains **22 active services** with zero overlap:

- **M R S Services:** 18 services (`S-MRS-01` through `S-MRS-18`)
- **Gravatar Services:** 3 services (`S-GRV-01` through `S-GRV-03`)
- **M R S IPTV:** 1 plan service (`S-IPTV-01`, covering 1, 2, 6, and 12 month tiers)

`18 + 3 + 1 = 22` — reconciled between frontend (`src/data/servicesData.ts`) and backend (`server/mrs-core/orders/catalog.ts`).

## 4. Audit Leads Verified & Repaired

| # | Reported Issue | Verified Evidence | Status |
|---|---|---|---|
| 1 | Placeholder `[ADD YOUR OWN EXPERIENCE HERE]` / `[INSERT YOUR OWN ...]` visible publicly | Found in `scripts/prerender.ts:281`, `src/data/guidesData.ts` (4 `experienceNotePlaceholder` + 5 `photoPlaceholder.caption` strings), and `src/utils/i18n.ts:131` | **Fixed** — replaced with factual operational notes grounded in actual M R S workflows (zero invented claims) |
| 2 | `/portal` appeared to return homepage HTML on public inspection | `scripts/prerender.ts` omitted `dist/portal/index.html`, causing static routing to fall back to homepage `dist/index.html` for non-JS requests | **Fixed** — dedicated `noindex, nofollow` prerendered HTML shells generated for `/portal`, `/request`, `/payment`, `/pay`, and `/admin` |
| 3 | Duplicated BDT/USD text | `S-MRS-06` stored `rateUSD: '$15 / 1,500 TK'` alongside `rateBDT: '1,500 TK'`, rendering `$15 / 1,500 TK (1,500 TK)`; `S-IPTV-01` repeated `1, 2, 6, 12 Month Plans` twice | **Fixed** — `S-MRS-06` normalized to `rateUSD: '$15 Fixed'`, `prerender.ts` deduplicates identical USD/BDT strings |
| 4 | Duplicated step numbering (`1. 1.`) | `scripts/prerender.ts:362` placed titles starting with `1. `, `2. `, `3. `, `4. ` inside an `<ol>` list | **Fixed** — leading numeric prefix stripped inside `<ol>` |
| 5 | Fixed-price `undefined` bug | `S-MRS-13`, `S-MRS-14`, `S-MRS-17`, and `S-MRS-18` lacked `fixedPriceUSD`, which caused `AIConciergeModal` to display `$undefined USD` | **Fixed** — added `fixedPriceUSD` on all 4 services and added safe fallback in `AIConciergeModal.tsx` |
| 6 | Stale service count in backend summary | `server/mrs-core/context7/index.ts:47` hardcoded `"16 production services"` | **Fixed** — dynamically reads `CATALOG_SERVICES.length` (22) |
| 7 | FAQ onboarding contradiction | `src/pages/FAQPage.tsx:17` claimed `"There is no public open registration"`, contradicting `POST /api/portal/register` in `ClientPortalPage.tsx` | **Fixed** — accurately documents both self-registration and automatic Client ID creation on first order |
| 8 | Outdated catalog verification date | `CATALOG_LAST_UPDATED_ISO` was `2026-12-06` | **Fixed** — updated to `2026-12-23` |
| 9 | Analytics PII defense-in-depth | `trackConversionEvent` passed raw `params` directly to `gtag` | **Hardened** — blocked PII keys (`name`, `email`, `phone`, `orderId`, `clientId`, `trxId`, `pin`, etc.) before dispatch |

## 5. Free-Tier Constraints & Manual Fallbacks

- **Database:** Firestore free tier (50k daily reads / 40k writes) or local `.mrs-data/store.json` (ephemeral on stateless containers unless mounted or backed by `FIREBASE_SERVICE_ACCOUNT` / `SUPABASE_SECRET_KEY`).
- **Email:** Lettr free/sandbox tier delivers only to the verified owner inbox until a custom domain is verified with DNS records and a live key is configured. When unconfigured, inquiries/orders are saved server-side with honest pending status.
- **File Uploads:** Stored server-side inside the isolated order workspace with 5 MB max size, extension allowlist, and 30-day retention purge. No automated antivirus engine is bundled on free tier; file types remain strictly allowlisted.
- **Payments:** Manual verification only by default (`bKash`, `Nagad`, `Payoneer`, `Skrill`, `Binance Pay`). Screenshots never auto-confirm payment without owner verification or signed ledger evidence.

## 6. Unresolved Owner Decisions (Do Not Publish Changes Without Confirmation)

1. Confirm final approved **USD and BDT prices** across all 22 services (note: fixed 1 USD = 100 BDT internal rate is currently used in defaults).
2. Confirm whether **Binance Pay** should remain enabled publicly (`cryptoEnabled` default vs owner-only).
3. Confirm published **payment account numbers** (`bKash 01810853282`, `Nagad 01792322734`, `Payoneer 108003450`, `Skrill 407108385`, `Binance UID 38927942`).
4. Confirm personal bio statements on `/about` (e.g., `"Technical writer since 2018"`, `"Certified in Computer Systems (360-hour intensive training)"`, and response-window wording).
5. Confirm **30-day file retention policy** and legal/jurisdiction details in `/terms`, `/privacy`, and `/refund`.
6. Decide whether to migrate **Client PIN hashing** from SHA-256 to salted `scrypt` (with transparent migration on login) — recommended before broad public launch.
7. Approve **production deployment** explicitly before publishing.
