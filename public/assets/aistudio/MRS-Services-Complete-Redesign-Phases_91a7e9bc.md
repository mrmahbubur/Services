# M R S Services Site: Complete Redesign (5 short phases)

Site: https://mrs-services.ai.studio/

How to use
1. Paste ONE phase at a time into the same Google AI Studio chat where the site was built.
2. Wait until it finishes, check the result, then paste the next phase.
3. If a phase stops halfway, send: "Continue from where you stopped. Only output the remaining files."
4. The phases are short on purpose, so they complete on the free plan. AI Studio fills in the small details itself.

---

# WHAT YOUR SCREENSHOTS SHOW

1. The desktop menu appears on the phone and runs off the right edge (BDT, EN and the buttons are cut off).
2. Prices wrap badly ("$50 – $100 / hour" and "5,000 – 10,000 TK / hour" break across lines). Formats differ between cards ("$25 USD" vs "$15 / 1,500 TK").
3. Two-column cards on a phone cut descriptions mid-sentence ("Gemini API…", "verified factua…").
4. The Guides grid leaves an empty slot (5 cards in 3 columns). Column counts also change from screen to screen.
5. The chat button covers "View All Services". The cookie notice is large, covers a heading, hides the bottom tab bar, and shows your analytics ID.
6. "How It Works" leaves the 5th step alone on its own row, and the steps are not visually connected.
7. The footer is very long (about 20 links, 10 sponsor chips, the tagline twice).
8. Style: neon cyan glow and grid background, a hot pink button that clashes, monospace uppercase labels (RATE, BDT EQUIVALENT, DETERMINISTIC PROCESS), and a tiny unreadable tagline in the logo.

---

# PHASE 1: DESIGN SYSTEM AND SHELL

```
Redesign the visual system of the whole site. Keep all content, data, routes and features. Change only styling and layout.

Identity: clean, trustworthy service marketplace. Light mode default, polished dark mode, keep the theme toggle.
Colors (CSS variables):
Light: bg #F6F8FA, surface #FFFFFF, surface-2 #EEF2F6, ink #0F172A, ink-2 #475569, line #E2E8F0, primary #0E7C86 (white text on it), accent #F5A524 for small highlights only, Camellia violet #6D4AE8, success #15803D, danger #B91C1C.
Dark: bg #0A0F1A, surface #111827, surface-2 #172033, ink #E8EEF7, ink-2 #9AA7BD, line #1F2A3D, primary #2CC4CF (dark text on it), accent #F5B544, Camellia violet #A78BFA.
Remove the hot pink, the neon glow and the grid background.

Fonts: Sora for headings, Inter for body (with Noto Sans Bengali as fallback), JetBrains Mono only for Client IDs, PINs, codes and invoice numbers. Prices use Inter with tabular numbers. No uppercase monospace labels; small section labels are 14px sentence case.

Layout rules: container max 1200px, side padding 16/24/32px. Spacing scale 4, 8, 12, 16, 24, 32, 48, 64, 96. Card grids are 1 column under 640px, 2 columns from 640 to 1023px, 3 columns from 1024px. Cards: 16px radius, 1px border, soft shadow. Buttons: 48px tall, 12px radius. Never cut text mid-sentence. No horizontal scroll at 360px width.

Shell:
- Header 64px mobile, 72px desktop. Desktop: logo, nav (Home, Services (16), Free Tools, IPTV, Guides, About & Contact, FAQ), then currency BDT/USD, language, theme toggle, Client Portal button. If the nav does not fit, extra items move into a "More" menu so nothing is ever cut off.
- Mobile: header shows logo, currency switch and menu button. A bottom tab bar, 64px (Home, Services, Pay, IPTV, Portal), is always visible and never covered. The menu drawer holds the rest (Free Tools, Guides, About & Contact, FAQ, legal links).
- Logo: wordmark "MRS" with a small "Ops" tag. Remove the tiny tagline from the header; show it once in the footer.
- Cookie notice: compact card above the bottom tab bar, 3 lines max, no analytics ID shown, buttons Accept All and Accept Essential.
- Camellia chat button: 56px violet round button at bottom-right, above the tab bar on mobile. Add extra bottom padding to the page so it never covers text.
- Footer: brand block, then link groups as accordions on mobile and columns on desktop. Payment methods as chips. Sponsored partner links in one compact collapsible row with the advertising disclosure. Tagline once.
```

---

# PHASE 2: HOME PAGE

```
Rebuild the Home page with the new design system. Keep all existing text and data.

Order: Hero, Trust row, Solution pillars, How it works, Featured Solutions, Guides, Camellia banner, Final CTA.

Hero: desktop two columns (text 7 / card 5), mobile stacked. Text: small pill (Professional Operations & Digital Engineering · Owner Verified), H1, subtitle, buttons: Explore 16 Services (primary), Live Client Workspace Console (secondary), Start with Camellia (violet outline). On mobile the buttons stack full width. The right card is "Popular right now": 3 services from the catalog with title, turnaround and price. It must show real catalog data, not decoration.

Trust row: 4 items, 2x2 grid on mobile, 4 in a row on desktop, each with icon, bold line, small line.

Solution pillars: 3 cards (M R S Services, Gravatar Services, M R S IPTV). Each has icon, title, count chip, description, 3 check lines, and a button pinned at the bottom. Equal heights. 1 column mobile, 3 columns desktop.

How it works: 5 steps. Desktop: horizontal stepper with a connecting line. Mobile: vertical stepper with numbered circles and a line. No orphan card.

Featured Solutions: 6 service cards in a 1/2/3 column grid. Card: category chip, turnaround chip with clock icon, title, 3-line description, price block, buttons Details and Request Quote (or Buy Now). Price block: the main price in the selected currency, large, never wrapping (put the unit on a second line if needed), and the other currency as small secondary text. Use one consistent price format on every card, including fixed prices like $25 and 1,500 TK. Do not change any price.

Guides (5 cards): on desktop and tablet the first card spans 2 columns and the rest take 1 column each, so there is no empty slot. 1 column on mobile. Show category, title, 3-line excerpt, "Read guide".

Camellia banner: violet-tinted card with icon, title, short text and a Start with Camellia button.

Final CTA: centered, with Book a Call (Calendly) and Direct Email buttons, and a small "Catalog verified & last updated" line.

All content must be visible without scroll animations. Section padding 64px mobile, 96px desktop.
```

---

# PHASE 3: SERVICES CATALOG, SERVICE DETAIL, ORDER FLOW

```
Apply the new design system to the Services catalog, Service detail and Quote/Order flow. Keep all data and logic.

Catalog: sticky filter bar with chips (All, M R S Services, Gravatar, IPTV), a search field, and sort by price or turnaround. Show a result count. Use the same service card as Home in a 1/2/3 column grid. Add a friendly empty state.

Service detail: title, category and turnaround chips, price block with both currencies, what is included, what the client provides, the process steps for this service, a short FAQ, related services. Desktop: content on the left and a sticky summary card on the right with price and the main button. Mobile: a sticky bottom bar (above the tab bar) with the price and the Request Quote or Buy Now button.

Order flow: 4-step stepper with progress (Details, Payment method, Payment proof, Confirmation). On mobile one focused step per screen, 48px inputs, inline error messages, and a collapsible summary card showing service, price and currency. Payment method step: bKash, Nagad, Binance, Payoneer and Skrill as selectable cards with clear instructions and a copy button for each account or ID. Proof step: transaction ID field and screenshot upload with preview. Confirmation step: order ID, next steps, and a link to the Client Portal. Keep entered data if the page is refreshed.
```

---

# PHASE 4: CLIENT PORTAL, IPTV, PAY

```
Apply the new design system to the Client Portal, IPTV VIP plans and Pay pages. Keep all data and logic.

Portal login: one centered card with Client ID and PIN fields (monospace, 48px), a show/hide PIN button, clear error messages, and a help link "Where do I find my Client ID?".

Portal dashboard: summary cards (Active orders, Awaiting payment, Delivered). Orders as cards on mobile and a table on desktop. Status badges that use both color and text (Awaiting payment, Verifying, In progress, Delivered). Order detail page with a status timeline, deliverables with download buttons, activation codes with a copy button, and a printable invoice button.

IPTV page: short hero, 4 plan cards (1, 2, 6, 12 months) in a 1/2/4 column grid with the 12-month plan marked "Best value", feature lists, a device setup section as tabs (Smart TV, Firestick, Android, iOS, Desktop), and an FAQ.

Pay page: choose an order or enter an order ID, payment method cards, proof submission, and a status tracker that shows the verification progress step by step.
```

---

# PHASE 5: REMAINING PAGES AND FINAL CHECK

```
Apply the new design system to: Free Tools Hub (ATS checker, DNS export helper, Proofreader), Guides list and Guide detail, About & Contact, FAQ, System Status, the legal pages (Terms, Privacy, Content Policy, Refund, Advertising Disclosure), and the admin area. Keep all data and logic.

- Free Tools: tool cards in a 1/2/3 column grid. Each tool page has an input panel and a result panel, stacked on mobile and side by side on desktop, with Run, Reset and Copy result buttons. Keep sponsor strips but slim (80px max) and labeled "Sponsored".
- Guides: list with category chips and search. Detail page with a 720px reading column, 18px text, table of contents on desktop, and related guides.
- About & Contact: story, service standards, contact form with validation, email, Calendly and social links.
- FAQ: accordion, one open at a time, with a search field.
- System Status: a card per service with green, amber or red status plus text, and the last checked time.
- Legal pages: 720px reading column, sticky table of contents on desktop.
- Admin: tables become card lists on mobile, with filters, status controls and confirmation dialogs.

Then check the whole site at 360, 390, 768, 1024 and 1280px wide in light and dark mode. Confirm: no horizontal scroll, no overlap, nothing hidden behind the bottom tab bar, cookie notice or chat button, tap targets at least 44px, readable contrast, and every existing feature still works (currency switch, language switch, ordering, payment proof, Client ID and PIN portal, activation codes, Camellia chat, sponsors, analytics). List what you fixed.
```

---

# IF SOMETHING IS STILL OFF (short fixes)

Prices still wrap:
```
Fix every price display on the site. The main price must never wrap. Use one format for all services: main price in the selected currency, the other currency smaller beneath it, unit on its own line if needed. Do not change any price values.
```

Bottom area still covered:
```
The chat button, cookie notice and bottom tab bar still overlap on mobile. Stack them correctly: tab bar at the bottom, cookie notice above it, chat button above that on the right. Add bottom padding so no text is ever hidden.
```

Phone menu still cut off:
```
The header menu is still cut off on narrow screens. Show only the logo, currency switch and menu button on screens under 1024px, and move all other links into the drawer and the bottom tab bar.
```
