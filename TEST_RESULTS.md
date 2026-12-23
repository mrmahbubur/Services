# M R S Services — Test Results

**Run Date:** December 23, 2026  
**Environment:** Local preview container (port `3000`, Node.js >=20)  
**Production Deployed:** No (awaiting explicit owner approval)

## Automated Results

| Check | Command / Target | Result | Evidence |
|---|---|---|---|
| Production build & prerender | `compile_applet` (`vite build && tsx scripts/prerender.ts`) | **PASS** | Build succeeded; 45 public URLs in `dist/sitemap.xml` |
| TypeScript check | `lint_applet` (`tsc --noEmit`) | **PASS** | Zero errors |
| Full integration & security suite | `npx tsx tests/lite6-verification.ts` | **PASS** | `ALL 21 VERIFICATION TESTS PASSED (21/21)` |
| Placeholder / duplication scan | `grep` across `dist/` app HTML/JS | **PASS** | Zero app matches (only original user attachments in `dist/assets/aistudio/` matched) |
| `/portal` prerender check | `dist/portal/index.html` | **PASS** | `<title>Client Portal | M R S</title>`, `noindex, nofollow`, `<h1>M R S Client Portal</h1>` |
| `S-MRS-06` rate check | `dist/services/ats-cv-resume/index.html` | **PASS** | `Standard rate: $15 Fixed (1,500 TK).` |
| `S-MRS-06` step list check | `dist/services/ats-cv-resume/index.html` | **PASS** | `<ol><li><strong>Source Extraction &amp; Brief Review:</strong>...` (no `1. 1.`) |
| `S-IPTV-01` rate check | `dist/services/iptv-vip-pass/index.html` | **PASS** | `Standard rate: 1, 2, 6, 12 Month Plans.` |
| `sitemap.xml` privacy check | `dist/sitemap.xml` | **PASS** | Zero `/portal`, `/admin`, `/payment`, `/pay`, or `/request` entries |
| Live server smoke check | `curl http://127.0.0.1:3000/*` | **PASS** | HTTP `200` on `/`, `/api/health/liveness`, `/api/health/readiness`, `/services`, `/services/ats-cv-resume`, `/guides`, `/portal`, `/faq`, `/privacy`, `/terms`, `/refund`; `/api/catalog` returned `22` services |

## Not Yet Run in This Environment

- Live production browser visual audit across 320px–1920px viewports and screen-reader assistive tech pass (manual owner QA step before publishing).
- Real outbound Lettr email delivery to external customer inboxes (requires verified sending domain + live `LETTR_API_KEY`).
- Real bank/MFS/Payoneer/Skrill settlement confirmation (manual owner verification by design).
