# M R S Services: SEO and Fulfilment Engine, Step by Step

Scope: the 12 M R S services and 3 Gravatar services on mrs-services.ai.studio. The IPTV plans are excluded because they resell unlicensed streams.

## Part A. Prepare the project (Day 1)

1. Create a new GitHub repository for the main site (not the IPTV repo). Keep `main` for production and `dev` for testing.
2. Choose the stack: Astro or Next.js (static export) for pages, Supabase for database and file storage, Stripe or your local gateway for payments, and Supabase Edge Functions for the worker.
3. Copy `.env.example` to `.env` and fill in: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY`, `SMTP_*`. Never commit `.env`. Add it to `.gitignore`.
4. If you stay on GitHub Pages for testing, set the base path (for example `base: '/Services/'`) and add a `404.html` that redirects to `index.html`.
5. Add `<meta name="robots" content="noindex">` to the test copy so it never competes with the real domain.

## Part B. SEO, in order

### B1. Make pages crawlable

1. Generate every page as static HTML at build time. Open View Source on a service page: your text must appear in the HTML, not only after JavaScript runs.
2. In Search Console, run URL Inspection on the homepage and one service page, then open View crawled page. Confirm the body text is visible.

### B2. Files at the site root

`robots.txt`:

```
User-agent: *
Allow: /
Disallow: /portal
Disallow: /admin
Sitemap: https://mrs-services.ai.studio/sitemap.xml
```

`sitemap.xml`: one `<url>` per public page (home, services, each service, each category, guides, tools, about, faq, policies). Generate it in a build script so it never goes stale. Put the real last-modified date in `<lastmod>`.

### B3. Per-page metadata

For every page write a unique title (under 60 characters), meta description (under 155), one H1, a self-referencing canonical, and Open Graph tags. Pattern:

- Title: `{Service name} | {Benefit} | M R S`
- Description: `{What you get}, {turnaround}, {price}. {Call to action}.`
- Example: `ATS CV Formatting Service | Pass Resume Filters | M R S`

### B3. Structured data (JSON-LD)

Add to each service page, filled with the real name, price, and currency:

```json
{
  "@context": "https://schema.org",
  "@type": "Service",
  "name": "ATS CV Formatting",
  "provider": { "@type": "Organization", "name": "M R S", "url": "https://mrs-services.ai.studio/" },
  "areaServed": "Worldwide",
  "offers": { "@type": "Offer", "price": "0.00", "priceCurrency": "USD" }
}
```

Also add `Organization` and `WebSite` on the homepage, `FAQPage` on `/faq`, `Article` on each guide, and `BreadcrumbList` on every inner page. Validate each type in Google's Rich Results Test.

### B4. Service page template (400+ words each)

1. Short summary (what it is, who it is for)
2. What you receive (deliverables list)
3. What I need from you (inputs)
4. Step-by-step process and turnaround
5. Price and what is not included
6. Sample or anonymised example
7. Four to six FAQs
8. Link to the matching guide and a clear Order button

### B5. Content and internal links

1. Each service links to one guide, and each guide links back to its service.
2. Publish one new guide every two weeks. Target specific searches, such as "how to export DNS zone file before changing nameservers".
3. Show real contact details, your real name, and the refund, terms, and privacy pages in the footer.

### B6. Speed and launch

1. Convert images to WebP with width and height set. Lazy-load images below the fold.
2. Test with PageSpeed Insights. Target LCP under 2.5 s on mobile.
3. Submit the sitemap in Google Search Console and Bing Webmaster Tools.
4. After two weeks, review the Pages report for "Crawled, not indexed" and fix thin pages first.

## Part C. The fulfilment engine

### C1. How each service is delivered

| Service | Automation | Method |
| --- | --- | --- |
| ATS CV formatting | High | Upload, AI draft, template render, your review |
| Technical writing | Medium | Brief form, AI draft, your edit |
| AI workflow automation | Medium | Scoping form, your build, test, hand-off |
| WordPress management | Low | Ticket, scheduled work, report |
| Remote IT support | Low | Booking, session, notes |
| DNS setup | Low | Zone audit checklist, manual change |
| Gravatar services | Low | Consultation, manual setup, checklist |

Rule: AI prepares, you approve. Nothing reaches the client unreviewed.

### C2. Database (Supabase, SQL)

```sql
create table orders (
  id uuid primary key default gen_random_uuid(),
  service_slug text not null,
  client_email text not null,
  status text not null default 'pending_payment',
  amount_cents int not null,
  currency text not null,
  payment_ref text unique,
  intake jsonb,
  created_at timestamptz default now()
);
create table deliverables (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  file_path text, notes text, approved boolean default false
);
alter table orders enable row level security;
```

Status flow: `pending_payment` to `paid` to `intake_complete` to `in_progress` to `in_review` to `delivered` (or `refunded`).

### C3. Build steps

1. **Order form.** One form per service with required fields, file upload (PDF/DOCX only, 5 MB limit), and a consent checkbox linking to Terms and Privacy. Validate with Zod on the server.
2. **Create the order.** The form calls a function that inserts an order as `pending_payment` and creates a Stripe Checkout session with the order id in `metadata`.
3. **Verify payment.** A webhook endpoint checks the Stripe signature, then sets the order to `paid` only on `checkout.session.completed`. Never trust the browser redirect as proof of payment. Make the handler idempotent (ignore a `payment_ref` already stored).
4. **Intake.** After payment, email the client a private link to finish intake. Save answers in `orders.intake`.
5. **Worker.** A function picks up `intake_complete` orders, sets `in_progress`, and runs the service pipeline (C4).
6. **Review gate.** Save the draft as a deliverable with `approved = false` and notify you. You edit and approve in the admin page.
7. **Delivery.** On approval, generate a signed download link (expires in 7 days), email it, and set `delivered`.
8. **Portal.** The client logs in with an email magic link and sees only their own orders (row-level security by email).
9. **Admin page.** Order queue sorted by age, status filters, approve, request changes, and refund buttons.

### C4. ATS CV pipeline (build this first)

1. Extract text from the client's PDF/DOCX.
2. Send CV text and the job posting to the Anthropic API from the backend, with this rule in the prompt: reorganise and reword using only facts present in the CV, never invent experience, skills, or dates.
3. Ask for JSON output (sections: summary, experience, skills, education) and validate it.
4. Render JSON into a single-column DOCX template with standard headings, then convert to a text-selectable PDF.
5. Run a check: no tables, no images, standard fonts, standard section names.
6. Save both files as an unapproved deliverable for your review.

Use the same pattern for writing: brief to draft to your edit to delivery.

### C5. Manual service workflows

- **DNS and Gravatar mapping:** collect the domain and registrar, then ask for delegated access, never passwords. Export the full zone file first. Preserve MX, SPF, DKIM, and DMARC records. Make one change at a time, verify with `dig`, and keep a rollback copy. Send the client a before/after report.
- **WordPress management:** use an invited admin account, take a backup before changes, log every change, and send a short report.
- **Remote IT support:** booking page, written scope, session notes, follow-up summary.

## Part D. Security and legal checklist

1. All API keys live only on the server. Rotate any key that was ever committed.
2. Rate-limit forms, validate uploads by type and size, and store files in a private bucket.
3. Delete client files after 30 days unless the client asks to keep them, and say so in the Privacy Policy.
4. Take payments only through a verified gateway. Do not use manual screenshot approval for new orders.
5. Keep the Refund Policy specific: what is refundable and when.
6. Disclose AI use in the Terms and on the service pages.

## Part E. 30-day plan

| Days | Task |
| --- | --- |
| 1–3 | Repo, stack, environment, base path, noindex on test copy |
| 4–7 | Pre-rendering, sitemap, robots, per-page metadata |
| 8–12 | JSON-LD, rewrite the 15 service pages with the template |
| 13–18 | Database, order form, Stripe checkout, webhook |
| 19–24 | ATS CV pipeline, review gate, delivery, portal |
| 25–27 | Admin page, manual-service tickets |
| 28–30 | Testing with real small orders, Search Console submission, launch |

## Part F. Test before launch

1. Pay with a Stripe test card and confirm the order moves to `paid` only after the webhook.
2. Send the webhook twice and confirm no duplicate order.
3. Upload a bad file type and an oversized file and confirm both are rejected.
4. Log in as client A and try to open client B's order. It must fail.
5. Run an ATS CV end to end and confirm nothing invented appears in the output.
6. Check that the sitemap lists only live pages and the test copy is noindexed.
