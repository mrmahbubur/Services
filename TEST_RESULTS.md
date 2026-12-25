# M R S Services — Test Results

**Run Date:** December 24, 2026  
**Environment:** Local preview container (port `3000`, Node.js >=20)  
**Production Deployed:** No (awaiting explicit owner approval)

## Automated Results

| Check | Command / Target | Result | Evidence |
|---|---|---|---|
| Production build & prerender | `compile_applet` (`vite build && tsx scripts/prerender.ts`) | **PASS** | Build succeeded; prerendered shells updated |
| TypeScript check | `lint_applet` (`tsc --noEmit`) | **PASS** | Zero errors |
| Full integration & security suite | `npx tsx tests/lite6-verification.ts` | **PASS** | `ALL 22 VERIFICATION TESTS PASSED (22/22)` (includes Scenario 22: salted `scrypt` PIN storage, legacy SHA-256 auto-upgrade, non-leaking duplicate email `409`, order/contact `idempotencyKey` dedup, honest `emailSent`/`emailStatus`) |
| Placeholder / duplication scan | `grep` across `dist/` app HTML/JS | **PASS** | Zero app matches (only original user attachments in `dist/assets/aistudio/` matched) |
| `/portal` prerender check | `dist/portal/index.html` | **PASS** | `<meta name="robots" content="noindex, nofollow" />` |
| `/privacy` prerender check | `dist/privacy/index.html` | **PASS** | Meta/OG/Twitter descriptions updated to `salted scrypt PIN hashes` |
| `S-MRS-06` rate check | `dist/services/ats-cv-resume/index.html` | **PASS** | `Standard rate: $15 Fixed (1,500 TK).` |
| `S-MRS-06` step list check | `dist/services/ats-cv-resume/index.html` | **PASS** | `<ol><li><strong>Source Extraction &amp; Brief Review:</strong>...` (no `1. 1.`) |
| `S-IPTV-01` rate check | `dist/services/iptv-vip-pass/index.html` | **PASS** | `Standard rate: 1, 2, 6, 12 Month Plans.` |
| `sitemap.xml` privacy check | `dist/sitemap.xml` | **PASS** | Zero `/portal`, `/admin`, `/payment`, `/pay`, or `/request` entries |
| Live server smoke check | `curl http://127.0.0.1:3000/*` | **PASS** | HTTP `200` on `/`, `/api/health/liveness`, `/api/health/readiness`, `/portal`, `/faq`, `/privacy`, `/terms`, `/refund`, `/services`, `/services/ats-cv-resume`; `/api/catalog` returned `22` services |

## Not Yet Run in This Environment

- Live production browser visual audit across 320px–1920px viewports and screen-reader assistive tech pass (manual owner QA step before publishing).
- Real outbound Lettr email delivery to external customer inboxes (requires verified sending domain + live `LETTR_API_KEY`).
- Real bank/MFS/Payoneer/Skrill settlement confirmation (manual owner verification by design).
