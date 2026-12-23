# M R S Services — Complete Website Audit, Repair & Implementation Specification

**Project:** M R S Services  
**Production website:** https://mrs-services.ai.studio/  
**Document purpose:** A single implementation brief for auditing, repairing, completing, testing, and preparing the existing M R S Services website.  
**Prepared:** 24 December 2026  
**Target environment:** Existing Google AI Studio project and its current deployment workflow  
**Budget constraint:** Free tools and free tiers only  
**Publishing rule:** Do not publish, deploy, overwrite production, or make public changes without the owner's explicit approval.

---

## 1. Project objective

Complete the existing M R S Services website as a professional, trustworthy, usable service-business platform. Improve and finish the current project rather than creating a replacement website.

The finished platform should let a visitor:

1. Understand what M R S offers.
2. Browse services and see clear scope, deliverables, prices, turnaround estimates, requirements, and exclusions.
3. Submit a service enquiry or order.
4. Receive a clear reference/order ID and next-step instructions.
5. Submit required project information and files safely.
6. See the status of an order through an authenticated client area, if the existing architecture supports it.
7. Follow clear payment instructions and submit payment evidence for manual review where applicable.
8. Receive progress updates, delivery information, and revision instructions.
9. Contact M R S when assistance is needed.

The owner must be able to review enquiries, orders, payment claims, submitted files, project progress, and delivery status using a secure, maintainable workflow.

### Explicit scope boundary

Work **only** on:

- `https://mrs-services.ai.studio/`
- The existing M R S Services codebase and its directly related pages, components, data, and workflows.

Do not modify or rebuild Camellia Shop, IPTV, Apps Store, charity projects, other Blogger sites, the portfolio, Gravatar, or any unrelated project. Do not create a second service website.

---

## 2. Non-negotiable project rules

### 2.1 Preserve the existing project

Before editing:

- Identify the framework, package manager, build command, deployment target, repository, environment variables, routes, and current data-storage approach.
- Inspect the complete source tree and existing implementation.
- Record the current production URL and the current source revision/commit.
- Create a separate working branch or a recoverable copy before making changes.
- Preserve existing working features, design assets, brand identity, content, routes, and data structures unless a documented defect requires a change.
- Do not replace the project with a generic template.
- Do not delete data, files, pages, customer records, orders, or existing integrations as part of cleanup.
- Do not expose secrets or private configuration in browser code, logs, screenshots, documentation, or commits.

### 2.2 Free-only implementation

Use free tools and free service tiers only. Before choosing a dependency or external service:

- Confirm that it has a usable free tier for the intended function.
- Document quotas, limitations, data retention, branding, and account requirements.
- Do not silently introduce a paid API, paid hosting, paid database, premium plugin, paid email provider, or subscription.
- Do not claim that a feature is free if it requires a paid plan after a trial or quota.
- If a required secure feature cannot be delivered reliably on free infrastructure, explain the limitation and propose a safe manual workflow rather than pretending it is automated.

Potential free-tier options may be evaluated, but none is pre-approved:
- Existing static hosting and repository workflow.
- A free-tier serverless function or backend only if currently available and suitable.
- A free-tier database only if its current limits and security controls are adequate.
- A free form/email workflow only if it does not expose private data or depend on an unapproved paid plan.

Do not migrate hosting simply to implement this specification.

### 2.3 Approval before public changes

The agent/developer may inspect, edit locally, create a branch, prepare files, run tests, and provide previews.

The agent/developer must **not**:
- Push directly to the production branch without permission.
- Trigger a production deployment.
- Change DNS, domains, hosting, billing, account settings, or payment destinations.
- Publish revised pricing or legal policies.
- Send messages to customers.
- Process or refund real payments.
- Delete or migrate production data.

Before deployment, provide a change summary, test results, preview URL or screenshots where available, and a clear approval request. Wait for explicit approval.

---

## 3. Current website baseline and audit notes

The supplied production URL is:

`https://mrs-services.ai.studio/`

The previous public-page inspection reported the following. These are **audit leads**, not proof that every backend feature is broken. Re-check each item against the current source and live site before changing it.

### 3.1 Previously observed public content

- The site presented 18 M R S service listings.
- It also referred to 3 Gravatar-related listings.
- The combined catalog was described as 22 advertised listings; reconcile this arithmetic and determine whether the 3 additional listings overlap with the 18 or are separate. Do not display an incorrect total.
- Five guides were reported.
- The catalog was described as last updated on 6 December 2026.
- Public routes inspected included the homepage, service catalog, FAQ, client portal, and About/Contact page.
- Individual service pages included AI & Digital Productivity and Advanced ATS CV & Resume.
- Some content was reasonably detailed, including deliverables, requirements, turnaround, exclusions, and quality checks.

### 3.2 Previously reported issues to verify

1. An unfinished placeholder was visible in a service category:
   `[ADD YOUR OWN EXPERIENCE HERE — Document client workflow insights for M R S Services.]`
   Replace it with accurate, verifiable business information. Do not invent clients, credentials, case studies, testimonials, or outcomes.
2. The `/portal` route appeared to return homepage content in one public inspection. Verify route handling, authentication, and the actual client dashboard.
3. Some service prices appeared to have duplicated BDT/USD conversion text. Establish one source of truth for prices and currency display.
4. Some service pages appeared to have duplicated step numbering, for example `1. 1.`. Correct list formatting.
5. Public descriptions of Client IDs, PINs, and payment methods did not establish that the complete transaction process worked. Test the actual workflow.
6. Test contact and enquiry submissions, notifications, file handling, order status, and delivery end to end.
7. Review the About/Contact page and payment instructions to ensure all published details are intended, accurate, and safe to disclose.

### 3.3 Baseline inventory required before implementation

Create an audit spreadsheet or Markdown table with:

| Area | What to record |
|---|---|
| Routes | Every public and private route, route purpose, current status |
| Services | Name, slug, category, description, price, currency, CTA |
| Content | Placeholder text, duplicate text, stale information, spelling |
| Forms | Fields, validation, submit destination, success/error states |
| Client portal | Login, registration, recovery, session handling, dashboard |
| Orders | Creation, reference ID, status, history, ownership |
| Payments | Accepted methods, instructions, evidence, verification status |
| Files | Upload, storage, access controls, download, retention |
| Notifications | Email or other notification provider, triggers, failures |
| Admin workflow | How the owner views and manages records |
| Analytics | Existing analytics, consent/privacy, event accuracy |
| Accessibility | Keyboard use, labels, contrast, focus, screen-reader basics |
| Performance | Build size, image weight, loading, mobile responsiveness |
| Security | Authentication, authorization, validation, secrets, abuse controls |

Do not mark an area complete based only on a visible button or a static success message.

---

## 4. Brand, positioning, and service catalog

### 4.1 Brand presentation

Keep the existing M R S Services identity unless the owner approves a redesign.

The site should communicate:
- Professional, dependable remote digital services.
- Clear and honest service scope.
- Practical customer support.
- Transparent pricing and turnaround estimates.
- Human review for work that requires judgement.
- Responsible use of AI tools, with human quality control.

Avoid exaggerated claims such as “guaranteed results,” “100% success,” “instant delivery,” “fully automatic” or “expert in every field” unless demonstrably true and appropriately qualified.

### 4.2 Service catalog integrity

Inspect all current service entries and preserve valid existing service names. Do not invent new services to reach a target count.

For every service, define:

1. Service name.
2. Category.
3. Short summary.
4. Intended customer.
5. Problems it addresses.
6. Included tasks.
7. Exact deliverables and file formats.
8. What the customer must provide.
9. Estimated turnaround and what starts the clock.
10. Number of included revisions, if any.
11. Price and currency.
12. Optional add-ons, if genuinely offered.
13. Exclusions and limitations.
14. Cancellation/refund conditions.
15. A clear enquiry/order action.

Use a consistent service detail layout. Avoid duplicated content and contradictory promises between cards, detail pages, FAQ, terms, and checkout/order pages.

### 4.3 Pricing source of truth

Create one structured service catalog data source, for example:

```ts
type Service = {
  id: string;
  slug: string;
  name: string;
  category: string;
  summary: string;
  description: string;
  priceAmount?: number;
  currency?: "USD" | "BDT";
  priceType: "fixed" | "starting_at" | "hourly" | "quote";
  deliverables: string[];
  requirements: string[];
  turnaround: string;
  revisions: string;
  exclusions: string[];
  active: boolean;
};
```

Requirements:
- Do not hardcode one price in a card and another on its detail page.
- Do not automatically calculate or display an exchange-rate conversion unless a current, reliable source is available and the owner approves the conversion method.
- If both currencies are accepted, store and display the approved amount for each currency explicitly.
- Clearly label “starting at,” “hourly,” and “custom quote.”
- Never imply that an indicative quote is a final confirmed price.
- Keep inactive services out of public ordering while preserving their records.
- Confirm every price with the owner before publication.

### 4.4 Content correction

- Remove all editor notes, TODOs, sample placeholders, and bracketed instructions from public pages.
- Replace placeholders only with verified information.
- Correct duplicated numbering and malformed lists.
- Standardize capitalization, punctuation, currency notation, date formats, and terminology.
- Keep English clear and professional.
- Do not publish fake reviews, customer logos, client names, portfolio samples, or fabricated statistics.
- Where a genuine case study is not available, use a clearly labelled illustrative example rather than presenting it as a real customer project.

---

## 5. Website information architecture

Retain existing URLs where possible. If a route must change, add a redirect and document it.

Recommended structure (adapt to the existing app rather than blindly creating duplicates):

- `/` — Homepage
- `/services` — Complete service catalog
- `/services/:slug` — Individual service details
- `/how-it-works` — Customer process
- `/about` — Verified business information
- `/contact` — Contact and enquiry
- `/faq` — Frequently asked questions
- `/guides` — Existing guides and templates
- `/order` or `/request-service` — Enquiry/order intake
- `/portal` — Client sign-in and client dashboard
- `/portal/orders/:id` — Customer-owned order details
- `/privacy` — Privacy notice
- `/terms` — Terms of service
- `/refunds` — Refund/cancellation policy
- `/payment` — Approved payment instructions, if a separate page is needed

The public navigation should be concise and usable on mobile. Private portal routes must not expose customer data to unauthenticated visitors.

---

## 6. Homepage requirements

The homepage should answer, within a few seconds:

- What is M R S Services?
- What types of work are available?
- Who can use the services?
- How does a customer start?
- How can a customer contact M R S?

Recommended sections:

1. **Header:** brand, primary navigation, services link, client portal link.
2. **Hero:** accurate value proposition and one primary CTA.
3. **Service categories:** concise category cards based on actual services.
4. **Featured services:** only genuinely offered services.
5. **How it works:** enquiry → scope confirmation → payment instructions → work → review → delivery.
6. **Why choose M R S:** verifiable strengths, not unsupported superlatives.
7. **Process and expectations:** turnaround, communication, revisions, privacy.
8. **FAQs:** consistent with actual policies and functionality.
9. **Contact CTA:** working enquiry path.
10. **Footer:** policies, contact, social links that are current and approved.

Avoid excessive animation, intrusive pop-ups, fake urgency, misleading countdowns, and buttons that do not perform a real action.

---

## 7. Service detail and ordering experience

Every service detail page must include:

- Service title and concise summary.
- Clear scope and intended outcome.
- Included tasks.
- Deliverables.
- Customer requirements.
- Price and currency or quote status.
- Estimated turnaround.
- Revision terms.
- Exclusions.
- Relevant FAQ.
- Working “Request this service” action.

### Order/enquiry form

Collect only what is needed. Suggested fields:

- Service (preselected when arriving from a service page).
- Customer name or preferred display name.
- Email address or another approved contact method.
- Country/time zone only if operationally needed.
- Project description and expected outcome.
- Required deliverables/file format.
- Desired deadline (clearly labelled as a request, not a promise).
- Relevant attachments, if secure upload is available.
- Agreement to the applicable terms and privacy notice.

Form behavior:
- Validate on client and server.
- Show field-level errors in plain language.
- Preserve non-sensitive form values after validation failure.
- Prevent accidental duplicate submissions with an idempotency key or equivalent.
- Show a success state only after the server confirms that the record was saved.
- Generate a non-guessable reference ID.
- Send the customer a confirmation only if the notification system actually succeeds or clearly reports that notification is pending.
- Never put passwords, PINs, payment credentials, or private files in query strings or analytics events.

If a secure backend is not available, implement a transparent enquiry-only workflow and clearly explain that the request is pending manual confirmation. Do not simulate a database-backed order.

---

## 8. Client account and portal

The portal is a critical feature and must be tested as a real authenticated system.

### 8.1 Authentication

If account functionality already exists, audit and repair it. If it does not, determine whether a secure free-tier backend is feasible before implementing it.

Requirements:
- Secure registration and sign-in.
- Passwords hashed by a trusted authentication provider; never store plaintext passwords.
- Secure session handling.
- Logout and session expiry.
- Password recovery using a verified channel.
- Rate limiting or abuse protection.
- Generic login errors that do not reveal whether an email is registered.
- Authorization checks on every private record request.
- No hardcoded shared Client ID/PIN as a substitute for authentication.
- No credentials stored in localStorage unless the chosen auth architecture explicitly documents a safe pattern; prefer provider-managed secure sessions/cookies.
- Do not log passwords, recovery tokens, session tokens, or sensitive form data.

If the current product uses Client ID plus PIN, document its threat model and replace weak or shared credentials with a secure design. A Client ID is an identifier, not a secret. A PIN must not be the sole protection for sensitive customer records unless a suitable secure authentication system supports it.

### 8.2 Client dashboard

A signed-in customer should see only their own:
- Profile/contact details that are necessary.
- Orders and reference IDs.
- Current order status.
- Timeline/history.
- Outstanding information requests.
- Payment review status (not private internal payment data).
- Approved progress updates.
- Delivered files and delivery instructions.
- Revision request options.
- Support/contact route.

Include loading, empty, error, and expired-session states. Never show another customer's order by changing an ID in the URL.

### 8.3 Admin access

The owner/admin area must:
- Require separate authenticated authorization.
- Use role-based access control.
- Avoid relying on a hidden URL or client-side flag.
- Record important changes to order status, payment status, and delivery.
- Show only the minimum customer information needed.
- Protect exports and downloads.
- Provide a safe way to disable an account or revoke access.

If the existing hosting cannot safely support an admin backend, document a manual secure process instead of adding a fake admin dashboard.

---

## 9. Order lifecycle and status model

Use a documented status model. Suggested statuses:

1. `enquiry_received`
2. `awaiting_scope_confirmation`
3. `awaiting_customer_information`
4. `quote_sent`
5. `awaiting_payment`
6. `payment_submitted`
7. `payment_under_review`
8. `payment_confirmed`
9. `in_progress`
10. `awaiting_customer_review`
11. `revision_requested`
12. `revision_in_progress`
13. `completed`
14. `cancelled`
15. `refunded` (only after a real refund is confirmed)

Rules:
- Define which roles may change each status.
- Validate allowed transitions on the server.
- Store timestamps and actor for each status change.
- Keep an audit trail; do not silently overwrite history.
- Notify the customer when appropriate.
- Do not mark payment confirmed based only on a customer-uploaded screenshot or text claim.
- Do not mark completed until the deliverable is actually available and checked.
- Explain statuses in customer-friendly language.

---

## 10. Payments and financial safety

The website may describe payment methods only after the owner confirms that they are current and authorized.

### 10.1 Manual payment review

If the current process uses bank/mobile financial service/crypto or other manual payment:
- Show only owner-approved payment destinations and instructions.
- Explain the exact reference/order ID the customer must include.
- Let customers submit a payment claim and optional evidence through a secure channel.
- Mark the claim `submitted` or `under_review`, not `paid`.
- Require the owner/admin to verify the transaction independently.
- Record reviewer, timestamp, amount, currency, and verification outcome.
- Keep failed, rejected, duplicate, and refunded claims distinguishable.
- Do not store full card numbers, passwords, wallet seed phrases, private keys, or banking login information.
- Do not ask customers to disclose sensitive authentication credentials.
- Do not automatically trust screenshots, transaction IDs, or browser-side success messages.

### 10.2 Payment integrations

Do not add a payment gateway unless:
- It is legally and operationally available to the business.
- It supports the required country and currency.
- Its free/transaction fees and terms are understood.
- Server-side verification and webhook validation can be implemented.
- The owner explicitly approves it.

Never claim a payment was received until verified by the provider or owner.

### 10.3 Refunds

Publish a clear policy explaining:
- When work begins.
- What happens if the customer cancels before work starts.
- What happens after work has begun.
- How incomplete or defective work is handled.
- How a refund request is submitted.
- That eligibility depends on the published terms and applicable law.

Do not promise automatic refunds unless the system truly supports them.

---

## 11. File upload, storage, and delivery

Customer files can contain personal or confidential information. Treat file handling as a security-sensitive feature.

### Upload controls
- Allow only necessary file types.
- Enforce file-size limits on the server.
- Validate actual file content, not only filename extensions or browser MIME type.
- Rename stored files using random, non-guessable identifiers.
- Store files outside public web roots or in private object storage.
- Do not expose direct public bucket URLs for private customer files.
- Scan files for malware where a suitable free and reliable mechanism is available; otherwise document the limitation and restrict file types.
- Prevent path traversal and executable file uploads.
- Apply per-user/per-order authorization to every upload and download.
- Limit upload rates and total storage use.
- Provide clear upload failure and retry messages.

### Retention and deletion
- Define how long original files, working files, and final deliverables are retained.
- Explain retention in the privacy notice.
- Provide a way to request deletion, subject to legal/operational obligations.
- Do not delete customer files automatically without a disclosed retention policy.
- Do not keep sensitive files indefinitely by default.

### Delivery
- Deliver only to the correct authenticated customer or verified contact.
- Use expiring, access-controlled download links where supported.
- Record delivery timestamp and file version.
- Clearly identify final files and any preview/watermarked files.
- Include format, usage notes, and revision instructions.
- Do not expose one customer's files to another customer.

If secure private file storage is not available on the free hosting plan, do not use a public folder as a workaround. Use an approved secure manual delivery method and disclose that the portal upload/delivery feature is not yet automated.

---

## 12. Notifications and customer communication

Define notification events:

- Enquiry received.
- More information required.
- Quote prepared.
- Payment instructions issued.
- Payment claim received.
- Payment verified or rejected.
- Work started.
- Preview ready.
- Revision requested.
- Final delivery ready.
- Order completed or cancelled.

Requirements:
- Use a verified sender/domain if available.
- Keep messages concise and professional.
- Include order reference, current status, and a safe link to the portal.
- Never include passwords, PINs, private file contents, payment credentials, or sensitive details in email.
- Handle notification failures without losing the underlying order.
- Record notification status and retry safely.
- Avoid sending duplicate messages on repeated requests.
- Do not claim that email was sent unless the provider confirms it.

If no free, reliable email integration is available, show the customer a clear on-screen confirmation and provide a manual contact route.

---

## 13. Admin operations and customer support

The owner needs a practical process to manage work:

- View new enquiries.
- Review and accept/decline requests.
- Ask for missing information.
- Confirm scope and quote.
- Issue approved payment instructions.
- Review payment claims.
- Update work status.
- Add customer-visible progress notes.
- Upload and approve final deliverables.
- Handle revision requests.
- Close or cancel orders.
- Record refunds only after completion.
- Search by order reference and customer contact.
- Export only necessary records securely.

Create an operations guide for the owner explaining each action and its consequences.

Support page/contact details must be accurate, monitored, and approved by the owner. Do not invent support hours or response-time guarantees.

---

## 14. Privacy, terms, and policy consistency

Review existing legal/policy pages and correct contradictions. This is a product-content review, not a substitute for legal advice.

### Privacy notice should explain
- What data is collected.
- Why each item is needed.
- Where it is stored.
- Which service providers process it.
- How long it is retained.
- How customers can request access/correction/deletion.
- How to contact the business about privacy.
- Any cookies or analytics used.

### Terms should explain
- Service scope and customer responsibilities.
- Quotes, payment, and when work begins.
- Delivery estimates and dependencies.
- Revisions and out-of-scope changes.
- Acceptable use and prohibited requests.
- Intellectual property and permitted use of deliverables.
- Cancellation and dispute process.
- Limitations and applicable law, reviewed by the owner.

### Refund policy should match
- Service descriptions.
- Payment workflow.
- Order statuses.
- Actual delivery and revision process.

Never publish fabricated legal guarantees or imply professional licensing/accreditation that is not held.

---

## 15. Design and responsive behavior

Preserve recognizable existing branding while improving consistency.

### Responsive requirements
Test at minimum:
- 320 px wide small mobile.
- 360–390 px common mobile.
- 768 px tablet.
- 1024 px small laptop.
- 1366 px desktop.
- 1920 px wide desktop.

Requirements:
- No horizontal overflow.
- No clipped buttons, headings, dialogs, or forms.
- Service cards adapt to screen width.
- Navigation works by keyboard and touch.
- Forms use suitable mobile input types.
- Tables become readable cards or scroll safely.
- Buttons have comfortable touch targets.
- Images preserve aspect ratio and do not distort.
- Text remains readable when browser zoom is increased.
- Fixed elements do not cover content or actions.

### Visual consistency
- Establish consistent typography, spacing, card styles, borders, buttons, form controls, and status indicators.
- Keep contrast accessible.
- Use meaningful icons; do not use icons as the only label.
- Use real, licensed, relevant images only.
- Optimize image sizes and lazy-load below-the-fold media.
- Respect reduced-motion preferences.
- Avoid unnecessary animation and heavy effects.

Do not perform a full visual redesign unless the audit demonstrates a real usability problem and the proposed design is shown for approval.

---

## 16. Accessibility

Target WCAG 2.2 AA practices where feasible.

Check:
- Semantic heading hierarchy.
- Descriptive page titles.
- Labels for every form control.
- Helpful validation messages associated with fields.
- Keyboard navigation and visible focus.
- Logical tab order.
- Sufficient color contrast.
- Alt text for meaningful images.
- Decorative images hidden from assistive technology.
- Accessible dialogs and menus.
- Screen-reader announcements for form submission and status changes.
- No color-only status communication.
- Captions/transcripts for meaningful audio/video.
- Reduced-motion support.

---

## 17. SEO and discoverability

Implement SEO without misleading search engines or visitors.

- Unique page title and meta description for homepage, catalog, and each service.
- One clear primary heading per page.
- Descriptive service URLs.
- Canonical URLs.
- XML sitemap and robots.txt appropriate to the hosting platform.
- Open Graph/social sharing metadata.
- Descriptive image alt text.
- Internal links between related services and guides.
- Structured data only where accurate and eligible.
- Do not add fake ratings, reviews, prices, addresses, or business claims to schema.
- Do not index private portal, login, order, or customer pages.
- Avoid duplicate service descriptions across many URLs.
- Add redirects for changed public routes.
- Check for broken links and missing metadata.

---

## 18. Analytics and measurement

First inspect whether analytics already exists. Do not add multiple overlapping analytics systems.

Measure only useful events, such as:
- `view_service`
- `click_service_enquiry`
- `start_enquiry`
- `submit_enquiry_success`
- `submit_enquiry_error`
- `portal_login_success`
- `order_status_view`
- `payment_instructions_view`

Rules:
- Do not send names, emails, phone numbers, order descriptions, file names, payment evidence, IDs, or other personal data to analytics.
- Do not fire success events before the backend confirms success.
- Do not count internal/admin testing as genuine customer conversion.
- Disclose analytics/cookies as required.
- Respect consent and privacy requirements.
- Provide a simple owner-readable measurement guide.

---

## 19. Technical quality and security

### Code quality
- Use the existing framework and conventions.
- Avoid unnecessary dependencies.
- Remove dead code only after proving it is unused.
- Keep components small and reusable.
- Centralize service data and shared UI.
- Use typed data models if the project uses TypeScript.
- Add clear error handling.
- Avoid hardcoded secrets and production credentials.
- Keep environment-specific configuration outside committed source.
- Document required environment variables without revealing values.

### Security checklist
- Server-side authorization for every private action.
- Server-side input validation and sanitization.
- CSRF protection where applicable.
- Secure authentication/session management.
- Rate limiting for login, recovery, forms, and uploads.
- Protection against XSS, injection, IDOR, path traversal, and open redirects.
- Secure HTTP headers where hosting allows.
- Dependency vulnerability review.
- No secrets in Git history or client bundles.
- No sensitive customer details in logs.
- No public access to private records or files.
- Safe error messages that do not reveal internal stack traces.
- Backups/export and recovery plan for any persistent data.

If the current static hosting architecture cannot implement a requirement securely, state that limitation. Do not imitate backend security with client-side-only checks.

---

## 20. Testing plan and acceptance criteria

A feature is complete only when it has been tested in the real environment available to the project.

### 20.1 Public pages
- Homepage loads without console errors.
- Every navigation link works.
- Every service card opens the correct detail page.
- Every service page displays the same approved price as the catalog.
- No placeholders or duplicated numbering remain.
- FAQ and policy pages match actual operations.
- No broken images or missing assets.

### 20.2 Forms
- Required-field validation works.
- Invalid email/inputs are rejected.
- Long text and special characters are handled safely.
- Duplicate submissions are prevented.
- Success appears only after confirmed save.
- Failure state is clear and recoverable.
- Form works on mobile and keyboard-only navigation.

### 20.3 Accounts and portal
- Registration and login work if supported.
- Invalid credentials are handled safely.
- Logout invalidates the session.
- Password recovery works through the verified process.
- Unauthenticated visitors cannot access private pages.
- Customer A cannot view or modify Customer B's records.
- Admin-only functions reject normal customer accounts.
- Session expiry and refresh behavior are correct.

### 20.4 Orders
- A valid enquiry creates exactly one record.
- Reference IDs are unique and non-guessable.
- Status transitions follow the documented rules.
- History records actor and timestamp.
- Customer sees only customer-safe information.
- Admin changes are auditable.

### 20.5 Payments
- Instructions match owner-approved details.
- Submitted evidence is private.
- A screenshot alone never marks payment as confirmed.
- Admin verification is recorded.
- Duplicate claims are identifiable.
- Rejected/failed claims have clear next steps.
- Refund status is not fabricated.

### 20.6 Files
- Allowed files upload successfully.
- Disallowed files are rejected.
- File-size limits work on server.
- Private files cannot be fetched by changing a URL or ID.
- Download links expire or require authorization as designed.
- Delivery goes to the correct customer.
- File retention/deletion behavior matches the policy.

### 20.7 Responsive and accessibility
- Test all viewport widths listed in Section 15.
- No horizontal overflow.
- Keyboard navigation works.
- Focus is visible.
- Labels and error messages are accessible.
- Contrast and zoom are usable.

### 20.8 Performance and deployment
- Production build succeeds.
- No blocking console errors.
- Images and scripts are reasonably optimized.
- Routes work on direct refresh.
- Environment configuration is correct.
- Deployment preview is tested before any production release.

### Definition of done

The project is ready for owner approval only when:
- All existing public pages have been inventoried.
- Every catalog entry has accurate approved information.
- All public CTAs have a real destination and behavior.
- Any implemented order, account, payment, and file workflows pass the relevant tests.
- Unsupported features are clearly labelled as manual or unavailable.
- No placeholders, fake success states, or fabricated business claims remain.
- Security and privacy checks are documented.
- Mobile and desktop tests pass.
- A change log and rollback instructions are provided.
- Production has not been changed without explicit approval.

---

## 21. Implementation sequence for Google AI Studio

Use the following staged process. Do not attempt a risky all-at-once rewrite.

### Stage A — Inspect only
1. Load the existing project.
2. Map files, routes, components, services, and data flow.
3. Identify the hosting/deployment process.
4. Locate forms, authentication, database calls, payment logic, file handling, and analytics.
5. Run the existing build and tests without changing production.
6. Produce an audit report with file paths and evidence.

**Output:** baseline report, route inventory, feature matrix, risk list.

### Stage B — Plan and protect
1. Create a working branch or copy.
2. Record the baseline commit/revision.
3. Identify changes that are content-only versus backend/security changes.
4. Identify free-tier constraints.
5. Prepare a file-by-file change plan.
6. List all owner decisions needed, especially prices, payment destinations, policies, and contact details.

**Output:** implementation plan and approval checklist.

### Stage C — Content and catalog repair
1. Fix placeholders.
2. Correct numbering and formatting.
3. Normalize service data.
4. Reconcile service counts and categories.
5. Establish approved price display.
6. Align service details, FAQs, and policies.
7. Check all internal links.

**Output:** corrected content on a private preview/working branch.

### Stage D — Frontend and responsive repair
1. Fix route rendering and navigation.
2. Repair service cards and detail pages.
3. Improve enquiry form usability.
4. Improve portal page states without pretending authentication exists.
5. Correct responsive layout and accessibility.
6. Optimize assets.

**Output:** tested frontend preview.

### Stage E — Backend workflow audit and implementation
1. Determine whether the current project has a real backend.
2. Verify storage and authentication architecture.
3. Implement only feasible secure features.
4. Add server-side validation and authorization.
5. Add order lifecycle and audit history.
6. Add secure file handling only if private storage is available.
7. Add payment review workflow without automatic false confirmation.
8. Add notifications only when a verified provider is configured.

**Output:** documented workflow, security review, tests, and clear manual fallbacks.

### Stage F — End-to-end testing
1. Test as a visitor.
2. Test as a customer.
3. Test as an admin.
4. Test unauthorized access.
5. Test failures, duplicates, expired sessions, invalid uploads, and network interruptions.
6. Test mobile and desktop.
7. Record test results and unresolved issues.

**Output:** acceptance report and issue list.

### Stage G — Owner review and deployment approval
1. Show before/after screenshots or preview.
2. Summarize changed files and behavior.
3. List features that are complete, partial, manual, or blocked.
4. Show test evidence.
5. Explain any free-tier limitations.
6. Provide rollback instructions.
7. Ask the owner for explicit production deployment approval.

**Output:** approval request. Stop here until approval is received.

---

## 22. Required deliverables

The implementation team/AI should produce:

1. `AUDIT_REPORT.md` — current state, route inventory, defects, evidence.
2. `IMPLEMENTATION_PLAN.md` — ordered changes and dependencies.
3. `SERVICE_CATALOG.md` or structured catalog data — approved service details and prices.
4. `TEST_PLAN.md` — test cases and expected results.
5. `TEST_RESULTS.md` — actual pass/fail results and evidence.
6. `SECURITY_PRIVACY_REVIEW.md` — data flow, access controls, risks, mitigations.
7. `OPERATIONS_GUIDE.md` — how the owner handles enquiries, orders, payments, files, and delivery.
8. `CHANGELOG.md` — files changed and why.
9. `ROLLBACK.md` — how to restore the previous version.
10. Updated source code on a non-production branch or private preview, ready for review.

Do not create empty documents merely to satisfy the list. If an item is not applicable, explain why.

---

## 23. Owner decisions that must not be guessed

The AI/developer must request confirmation before changing or publishing:

- Final service prices and currencies.
- Whether a service is active, paused, or removed.
- Accepted payment methods and exact payment instructions.
- Refund and cancellation terms.
- Public contact details and support hours.
- Customer file retention period.
- Whether customers may create accounts or only submit enquiries.
- Whether the owner wants manual or automated payment verification.
- Any public claim about experience, qualifications, guarantees, or testimonials.
- Any new third-party provider or data processor.
- Any production deployment.

Do not ask the owner to repeat information that is already clearly present and verified in the source. Present only unresolved decisions.

---

## 24. Final instruction to the AI developer

You are maintaining an existing production service website, not designing a speculative demo.

Your priorities, in order:

1. Preserve the existing project and its data.
2. Establish what actually works.
3. Correct factual/content defects.
4. Make every public action honest and functional.
5. Protect customer accounts, orders, payment evidence, and files.
6. Use free infrastructure only and disclose its limits.
7. Test every implemented workflow.
8. Keep production unchanged until the owner explicitly approves deployment.

Never fake a backend, payment confirmation, email notification, file upload, login, order record, or analytics event. Never invent business facts, testimonials, prices, or credentials. When a feature cannot be implemented safely with the existing free architecture, explain the blocker and offer a transparent manual alternative.

**Final scope reminder: M R S Services website only — https://mrs-services.ai.studio/.**
