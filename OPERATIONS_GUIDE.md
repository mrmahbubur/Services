# M R S Services — Owner Operations Guide

This guide summarizes the day-to-day workflow for managing M R S Services inside `/admin` and `/portal`.

## 1. Reviewing Enquiries & Orders
- Sign in at `/admin` using your owner passcode (set via `MRS_ADMIN_PASSWORD` or the one-time setup form if unset).
- New contact inquiries and service orders appear in the Orders / Inquiries queue with unique non-guessable reference IDs.
- Use **Needs Info / On Hold** whenever client inputs are missing; this pauses the turnaround clock and alerts the client in `/portal`.

## 2. Issuing Quotes & Payment Instructions
- Confirm scope, deliverables, exclusions, and turnaround in writing before requesting payment.
- Mode A services show a locked preview prior to settlement; Mode B collects a 50% deposit; Mode C requires prepayment.
- Always double-check that displayed payment accounts match your current active receiving accounts before enabling them publicly.

## 3. Verifying Manual Payment Claims
- Treat uploaded screenshots and transaction IDs strictly as claims (`submitted` / `under_review`).
- Cross-check the exact amount, currency, sender reference, and TrxID inside your real bKash/Nagad/Payoneer/Skrill/Binance statement before approving.
- Never approve duplicate TrxIDs or mismatched receiver accounts; use **Reject** or **Request 2nd Proof** with clear next steps.

## 4. Executing Work & Passing Stage 6 Human Expert Checkup
- Complete the 8-stage fulfilment checklist inside the order's Work Completion console.
- Every client-owned deliverable requires completing **Stage 6: Human Expert Checkup** (freshness verified by SHA-256 draft fingerprint). Editing a draft after sign-off invalidates the approval and requires re-checking.
- Export the JSON A-to-Z Audit Report for internal record-keeping if needed.

## 5. Delivery, Revisions & Retention
- Release final deliverables only after checkup passes and required payment verification is recorded.
- Handle revision requests inside the order thread so every status change and actor timestamp stays audited.
- Uploaded customer files follow the 30-day retention purge policy unless extended retention is agreed.

## 6. Outbound Email (Lettr)
- Check email transport status in the Admin console. While using a sandbox `LETTR_API_KEY`, emails deliver only to the verified owner inbox.
- To deliver transactional emails to real customers, verify your sending domain DNS records in Lettr and switch `LETTR_API_KEY` to a live key in server environment secrets.
