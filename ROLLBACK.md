# M R S Services — Rollback Procedure

**Notice:** Production (`https://mrs-services.ai.studio/`) was **not** modified during this audit and repair pass. All changes are strictly local/preview until explicitly approved.

## Reverting Local Changes via Git

1. Inspect modified and newly added files:
   ```bash
   git status
   git diff --stat
   ```
2. To revert code changes from this pass back to the previous committed revision:
   ```bash
   git checkout -- src/data/guidesData.ts src/pages/GuideDetailPage.tsx src/utils/i18n.ts \
     src/data/servicesData.ts src/components/AIConciergeModal.tsx server/mrs-core/context7/index.ts \
     src/data/siteMetadata.ts src/pages/FAQPage.tsx src/components/RouteSeoManager.tsx \
     src/utils/analytics.ts scripts/prerender.ts CHANGELOG.md
   ```
3. To remove newly added documentation files (if undesired):
   ```bash
   rm -f AUDIT_REPORT.md IMPLEMENTATION_PLAN.md SERVICE_CATALOG.md TEST_PLAN.md \
     TEST_RESULTS.md SECURITY_PRIVACY_REVIEW.md OPERATIONS_GUIDE.md ROLLBACK.md
   ```
4. Rebuild and verify:
   ```bash
   npm run build
   npm run lint
   npx tsx tests/lite6-verification.ts
   ```

## Data Safety Note

- No Firestore documents, `.mrs-data/store.json` records, customer orders, payment accounts, or `firestore.rules` were deleted or migrated during this pass.
- No DNS, domain, hosting, or secret environment variables were modified.
