import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_SERVICES, INITIAL_SETTINGS } from '../src/data/servicesData.js';
import { SPONSOR_SUPPORT_LINKS } from '../src/data/sponsorsData.js';
import { GUIDE_TEMPLATES, getGuideForService } from '../src/data/guidesData.js';
import { getServiceWorkflowContent } from '../src/data/serviceWorkflows.js';
import {
  LIVE_SITE_URL,
  SITE_NAME,
  SITE_FULL_TITLE,
  SITE_DESCRIPTION,
  OG_IMAGE_ABSOLUTE_URL,
  OG_IMAGE_ALT,
  OG_IMAGE_WIDTH,
  OG_IMAGE_HEIGHT,
  OWNER_NAME,
  OWNER_EMAIL,
  OWNER_PHONE,
  CATALOG_LAST_UPDATED_ISO,
  CATALOG_LAST_UPDATED_DISPLAY,
  CATEGORY_DEFINITIONS,
  VERIFIED_SOCIAL_PROFILES,
  getCatalogStats,
  getCategorySlug,
} from '../src/data/siteMetadata.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

interface RouteSpec {
  routePath: string;
  canonicalPath: string;
  title: string;
  description: string;
  ogType?: 'website' | 'article';
  robots?: string;
  includeInSitemap?: boolean;
  priority?: string;
  jsonLd: Record<string, any>[];
  bodyHtml: string;
}

const baseUrl = LIVE_SITE_URL.replace(/\/+$/, '');
const activeServices = INITIAL_SERVICES.filter((s) => s.active !== false);
const stats = getCatalogStats(activeServices);
const mrsCount = stats.categoryCounts.find((c) => c.slug === 'mrs-services')?.count ?? 0;
const grvCount = stats.categoryCounts.find((c) => c.slug === 'gravatar-services')?.count ?? 0;

const orgSchema = {
  '@type': 'Organization',
  '@id': `${baseUrl}/#organization`,
  name: SITE_NAME,
  legalName: `${SITE_NAME} — Professional Automation & Digital Services`,
  url: `${baseUrl}/`,
  logo: `${baseUrl}/brand/icons/mrs_icon_v1.svg`,
  image: OG_IMAGE_ABSOLUTE_URL,
  email: OWNER_EMAIL,
  telephone: OWNER_PHONE,
  founder: {
    '@type': 'Person',
    name: OWNER_NAME,
  },
  sameAs: VERIFIED_SOCIAL_PROFILES.map((p) => p.url),
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: OWNER_EMAIL,
    telephone: OWNER_PHONE,
    availableLanguage: ['English', 'Bengali'],
  },
};

const websiteSchema = {
  '@type': 'WebSite',
  '@id': `${baseUrl}/#website`,
  name: SITE_NAME,
  url: `${baseUrl}/`,
  publisher: { '@id': `${baseUrl}/#organization` },
};

function buildShell(mainContentHtml: string): string {
  const socialLinksHtml = VERIFIED_SOCIAL_PROFILES.map(
    (p) => `<li><a href="${escapeHtml(p.url)}" rel="noopener noreferrer">${escapeHtml(p.label)} (${escapeHtml(p.handle)})</a></li>`
  ).join('');

  return `
<div class="mrs-prerender-shell">
  <header>
    <nav aria-label="Main Navigation">
      <a href="/">${escapeHtml(SITE_NAME)}</a> ·
      <a href="/services">Services (${stats.totalServices})</a> ·
      <a href="/services/category/mrs-services">M R S Services (${mrsCount})</a> ·
      <a href="/services/category/gravatar-services">Gravatar (${grvCount})</a> ·
      <a href="/iptv">IPTV</a> ·
      <a href="/tools">Free Tools</a> ·
      <a href="/guides">Guides (${GUIDE_TEMPLATES.length})</a> ·
      <a href="/about">About &amp; Contact</a> ·
      <a href="/faq">FAQ</a>
    </nav>
  </header>
  <main>
    ${mainContentHtml}
  </main>
  <footer>
    <section>
      <p><strong>${escapeHtml(SITE_NAME)}</strong> — Automate. Deliver. Grow. Operated by ${escapeHtml(OWNER_NAME)} (<a href="mailto:${escapeHtml(OWNER_EMAIL)}">${escapeHtml(OWNER_EMAIL)}</a>).</p>
      <p>Catalog last updated: <time datetime="${CATALOG_LAST_UPDATED_ISO}">${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
    </section>
    <nav aria-label="Footer Links">
      <ul>
        <li><a href="/services">All ${stats.totalServices} Services</a></li>
        <li><a href="/services/category/mrs-services">M R S Services (${mrsCount})</a></li>
        <li><a href="/services/category/gravatar-services">Gravatar Services (${grvCount})</a></li>
        <li><a href="/services/category/mrs-iptv">M R S IPTV Plans</a></li>
        <li><a href="/guides">Technical Guides &amp; Templates</a></li>
        <li><a href="/disclosure">Advertising Disclosure</a></li>
        <li><a href="/content-policy">Content Policy</a></li>
        <li><a href="/terms">Terms of Service</a></li>
        <li><a href="/privacy">Privacy Policy</a></li>
        <li><a href="/refund">Refund Policy</a></li>
      </ul>
    </nav>
    <section aria-label="Verified Profiles">
      <ul>${socialLinksHtml}</ul>
    </section>
  </footer>
</div>`.trim();
}

function buildRoutes(): RouteSpec[] {
  const routes: RouteSpec[] = [];

  // 1. Home
  const homeBody = buildShell(`
    <article>
      <h1>Professional Technical &amp; Digital Solutions, Delivered on Time</h1>
      <p>${escapeHtml(SITE_DESCRIPTION)}</p>
      <p><time datetime="${CATALOG_LAST_UPDATED_ISO}">Last updated: ${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
      <section>
        <h2>Three Solution Pillars</h2>
        <ul>
          <li><a href="/services/category/mrs-services">M R S Services (${mrsCount} Services)</a> — AI workflow automation, technical writing, WordPress management, remote IT support, DNS setup, and ATS CV formatting.</li>
          <li><a href="/services/category/gravatar-services">Gravatar Services (${grvCount} Services)</a> — Identity consultation, profile personalization, and custom domain mapping.</li>
          <li><a href="/iptv">M R S IPTV VIP Pass</a> — 1, 2, 6, and 12 month plans with player configuration support.</li>
        </ul>
      </section>
      <section>
        <h2>Guides &amp; Documentation</h2>
        <ul>
          ${GUIDE_TEMPLATES.map((g) => `<li><a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a> — ${escapeHtml(g.directAnswer)}</li>`).join('\n          ')}
        </ul>
      </section>
      <p>Read our <a href="/disclosure">Advertising Disclosure</a> or launch the <a href="/portal">Client Portal</a>.</p>
    </article>
  `);

  routes.push({
    routePath: '/',
    canonicalPath: '/',
    title: SITE_FULL_TITLE,
    description: SITE_DESCRIPTION,
    includeInSitemap: true,
    priority: '1.0',
    jsonLd: [orgSchema, websiteSchema],
    bodyHtml: homeBody,
  });

  const formatRatePair = (usd: string, bdt: string, sep = ' / ') =>
    usd.trim() === bdt.trim() ? usd.trim() : `${usd}${sep}(${bdt})`;

  // 2. All Services Catalog
  const allServicesTable = activeServices
    .map(
      (s) =>
        `<tr><td>${escapeHtml(s.serviceId)}</td><td><a href="/services/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a></td><td>${escapeHtml(s.category)}</td><td>${escapeHtml(formatRatePair(s.rateUSD, s.rateBDT, ' '))}</td><td>${escapeHtml(s.typicalTurnaround)}</td></tr>`
    )
    .join('');

  routes.push({
    routePath: '/services',
    canonicalPath: '/services',
    title: `Service Catalog (${stats.totalServices}) | M R S`,
    description: `Browse ${stats.totalServices} M R S technical automation, writing, DNS, ATS CV, Gravatar identity, and IPTV setup services with clear USD and BDT pricing.`,
    includeInSitemap: true,
    priority: '0.9',
    jsonLd: [
      orgSchema,
      {
        '@type': 'ItemList',
        name: 'M R S Services Catalog',
        numberOfItems: activeServices.length,
        itemListElement: activeServices.map((s, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: s.name,
          url: `${baseUrl}/services/${s.slug}`,
        })),
      },
    ],
    bodyHtml: buildShell(`
      <article>
        <h1>${stats.totalServices} Professional Digital Solutions</h1>
        <p>Compare ${stats.totalServices} services across <a href="/services/category/mrs-services">M R S Services (${mrsCount})</a>, <a href="/services/category/gravatar-services">Gravatar Services (${grvCount})</a>, and <a href="/services/category/mrs-iptv">M R S IPTV</a>.</p>
        <p><time datetime="${CATALOG_LAST_UPDATED_ISO}">Last updated: ${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
        <table>
          <thead><tr><th>ID</th><th>Service</th><th>Category</th><th>Rate (USD / BDT)</th><th>Turnaround</th></tr></thead>
          <tbody>${allServicesTable}</tbody>
        </table>
      </article>
    `),
  });

  // 3. Category Pages (each receives ONLY its own category items)
  for (const cat of CATEGORY_DEFINITIONS) {
    const catItems = activeServices.filter((s) => s.category === cat.name);
    const catTable = catItems
      .map(
        (s) =>
          `<tr><td>${escapeHtml(s.serviceId)}</td><td><a href="/services/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a></td><td>${escapeHtml(s.rateUSD.trim() === s.rateBDT.trim() ? s.rateUSD : `${s.rateUSD} · ${s.rateBDT}`)}</td><td>${escapeHtml(s.typicalTurnaround)}</td></tr>`
      )
      .join('');
    const faqHtml = cat.faqs
      .map((f) => `<section><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></section>`)
      .join('');

    routes.push({
      routePath: `/services/category/${cat.slug}`,
      canonicalPath: `/services/category/${cat.slug}`,
      title: cat.title,
      description: cat.description,
      includeInSitemap: true,
      priority: '0.9',
      jsonLd: [
        orgSchema,
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: 'Services', item: `${baseUrl}/services` },
            { '@type': 'ListItem', position: 3, name: cat.name, item: `${baseUrl}/services/category/${cat.slug}` },
          ],
        },
        {
          '@type': 'ItemList',
          name: cat.name,
          numberOfItems: catItems.length,
          itemListElement: catItems.map((s, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: s.name,
            url: `${baseUrl}/services/${s.slug}`,
          })),
        },
      ],
      bodyHtml: buildShell(`
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/services">Services</a> / ${escapeHtml(cat.name)}</nav>
          <h1>${escapeHtml(cat.name)} (${catItems.length})</h1>
          <p>${escapeHtml(cat.directAnswer)}</p>
          <p><time datetime="${CATALOG_LAST_UPDATED_ISO}">Last updated: ${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
          <section><h2>Who It Is For</h2><p>${escapeHtml(cat.audience)}</p></section>
          <section><h2>How to Choose</h2><p>${escapeHtml(cat.selectionTip)}</p></section>
          <table>
            <thead><tr><th>ID</th><th>Service</th><th>Rate</th><th>Turnaround</th></tr></thead>
            <tbody>${catTable}</tbody>
          </table>
          ${faqHtml}
          <section><h2>Quality Control &amp; Client Isolation</h2><p>Orders under ${escapeHtml(cat.name)} follow a documented intake, written scope confirmation, and human quality-check workflow inside your isolated Client Portal.</p></section>
        </article>
      `),
    });
  }

  // 4. Individual Service Pages (each receives ONLY that single service's content)
  for (const svc of activeServices) {
    const catSlug = getCategorySlug(svc.category);
    const canonicalPath = `/services/${svc.slug}`;
    const serviceJsonLd: Record<string, any>[] = [
      orgSchema,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${baseUrl}/services` },
          { '@type': 'ListItem', position: 3, name: svc.category, item: `${baseUrl}/services/category/${catSlug}` },
          { '@type': 'ListItem', position: 4, name: svc.name, item: `${baseUrl}${canonicalPath}` },
        ],
      },
      {
        '@type': 'Service',
        name: svc.name,
        serviceType: svc.category,
        description: svc.shortDescription,
        provider: { '@id': `${baseUrl}/#organization` },
        areaServed: 'Worldwide',
        offers: {
          '@type': 'Offer',
          priceCurrency: 'USD',
          price: String(svc.fixedPriceUSD || svc.minPriceUSD || 15),
          url: `${baseUrl}${canonicalPath}`,
        },
      },
    ];
    if (svc.faq && svc.faq.length > 0) {
      serviceJsonLd.push({
        '@type': 'FAQPage',
        mainEntity: svc.faq.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }

    const inclusionsHtml = svc.inclusions.map((i) => `<li>${escapeHtml(i)}</li>`).join('');
    const requiredInputsHtml = (svc.clientMustProvide || ['Project brief and specifications', 'Sample inputs or reference files'])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
    const notIncludedHtml = (svc.notIncluded || ['Third-party subscription fees', 'Hardware or domain registration renewals'])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
    const matchingGuide = getGuideForService(svc.serviceId || svc.slug);
    const workflow = getServiceWorkflowContent(svc);
    const workflowStepsHtml = workflow.workflowSteps
      .map((ws) => `<li><strong>${escapeHtml(ws.title.replace(/^\d+\.\s*/, ''))}:</strong> ${escapeHtml(ws.detail)}</li>`)
      .join('');
    const faqHtml = (svc.faq || [])
      .map((f) => `<section><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></section>`)
      .join('');

    const singleServiceHtml = buildShell(`
      <article>
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/services">Services</a> / <a href="/services/category/${escapeHtml(catSlug)}">${escapeHtml(svc.category)}</a> / ${escapeHtml(svc.name)}</nav>
        <h1>${escapeHtml(svc.name)}</h1>
        <p>${escapeHtml(svc.shortDescription)}</p>
        <p>${escapeHtml(workflow.audienceSummary)}</p>
        <p><time datetime="${CATALOG_LAST_UPDATED_ISO}">Last verified: ${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
        <table>
          <tbody>
            <tr><th>Service ID</th><td>${escapeHtml(svc.serviceId)}</td></tr>
            <tr><th>Category</th><td>${escapeHtml(svc.category)}</td></tr>
            <tr><th>USD Rate</th><td>${escapeHtml(svc.rateUSD)}</td></tr>
            <tr><th>BDT Rate</th><td>${escapeHtml(svc.rateBDT)}</td></tr>
            <tr><th>Turnaround SLA</th><td>${escapeHtml(svc.typicalTurnaround)}</td></tr>
          </tbody>
        </table>
        <section><h2>What You Receive</h2><ul>${inclusionsHtml}</ul></section>
        <section><h2>What We Need From You</h2><ul>${requiredInputsHtml}</ul></section>
        <section><h2>Step-by-Step Process &amp; Turnaround (${escapeHtml(svc.typicalTurnaround)})</h2><ol>${workflowStepsHtml}</ol></section>
        <section><h2>Price &amp; What Is Not Included</h2><p>Standard rate: ${escapeHtml(formatRatePair(svc.rateUSD, svc.rateBDT, ' '))}. Guarantee: ${escapeHtml(svc.guarantee || 'Work matches the agreed scope or we fix it free.')}</p><ul>${notIncludedHtml}</ul></section>
        <section><h2>${escapeHtml(workflow.anonymisedExample.title)}</h2><p><strong>Brief:</strong> ${escapeHtml(workflow.anonymisedExample.scenario)}</p><p><strong>Outcome:</strong> ${escapeHtml(workflow.anonymisedExample.outcome)}</p></section>
        <section><h2>AI Assistance &amp; Quality Review Disclosure</h2><p>${escapeHtml(workflow.aiDisclosure)}</p></section>
        <section><h2>Frequently Asked Questions</h2>${faqHtml}</section>
        <section><h2>Related Preparation Guide</h2><p><a href="/guides/${escapeHtml(matchingGuide.slug)}">${escapeHtml(matchingGuide.title)}</a> — ${escapeHtml(matchingGuide.directAnswer)}</p></section>
        <p><a href="/order/${escapeHtml(svc.serviceId)}">Start Order / Request Quote (${escapeHtml(svc.serviceId)})</a> · <a href="/services">Back to All ${stats.totalServices} Services</a></p>
      </article>
    `);

    const baseServiceTitle = `${svc.name} | M R S`;
    const serviceTitle = baseServiceTitle.length <= 60 ? baseServiceTitle : `${svc.name.slice(0, 51).trim()} | M R S`;
    const combinedSummary = `${svc.shortDescription.replace(/\.+$/, '')}, ${svc.typicalTurnaround}, ${svc.rateUSD}. Order at M R S.`;
    const serviceDescription =
      combinedSummary.length <= 155
        ? combinedSummary
        : `${svc.shortDescription.slice(0, 152).trim()}...`.slice(0, 155);

    // Canonical slug page (in sitemap)
    routes.push({
      routePath: canonicalPath,
      canonicalPath,
      title: serviceTitle,
      description: serviceDescription,
      includeInSitemap: true,
      priority: '0.8',
      jsonLd: serviceJsonLd,
      bodyHtml: singleServiceHtml,
    });

    // Legacy ID path -> sets canonical strictly to /services/<slug> and excluded from sitemap
    routes.push({
      routePath: `/services/${svc.serviceId}`,
      canonicalPath,
      title: serviceTitle,
      description: serviceDescription,
      robots: 'noindex, follow',
      includeInSitemap: false,
      jsonLd: serviceJsonLd,
      bodyHtml: singleServiceHtml,
    });
  }

  // 5. Guides Index & Detail Pages
  routes.push({
    routePath: '/guides',
    canonicalPath: '/guides',
    title: `Technical Guides & Checklists (${GUIDE_TEMPLATES.length}) | M R S`,
    description:
      'Step-by-step M R S guides for scoping AI workflows, building ATS-compliant CVs, and configuring domain DNS and Gravatar mappings safely.',
    includeInSitemap: true,
    priority: '0.8',
    jsonLd: [
      orgSchema,
      {
        '@type': 'ItemList',
        name: 'M R S Technical Guides',
        numberOfItems: GUIDE_TEMPLATES.length,
        itemListElement: GUIDE_TEMPLATES.map((g, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: g.title,
          url: `${baseUrl}/guides/${g.slug}`,
        })),
      },
    ],
    bodyHtml: buildShell(`
      <article>
        <h1>M R S Guides &amp; Technical Resources (${GUIDE_TEMPLATES.length})</h1>
        <p>Practical scoping checklists, comparison tables, and structured implementation notes.</p>
        <p><time datetime="${CATALOG_LAST_UPDATED_ISO}">Last updated: ${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
        <ul>
          ${GUIDE_TEMPLATES.map(
            (g) => `<li><a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a> — By ${escapeHtml(g.author)} · Updated <time datetime="${escapeHtml(g.updatedAt)}">${escapeHtml(g.updatedAt)}</time><p>${escapeHtml(g.directAnswer)}</p></li>`
          ).join('\n          ')}
        </ul>
      </article>
    `),
  });

  for (const guide of GUIDE_TEMPLATES) {
    const sectionsHtml = guide.sections
      .map(
        (sec) => `
        <section>
          <h2>${escapeHtml(sec.heading)}</h2>
          <p>${escapeHtml(sec.body)}</p>
          ${sec.steps ? `<ul>${sec.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ul>` : ''}
          ${sec.fieldNote ? `<p>${escapeHtml(sec.fieldNote)}</p>` : ''}
        </section>`
      )
      .join('');

    const comparisonHtml = guide.comparisonRows
      ? `<table><thead><tr><th>Approach</th><th>Best For</th><th>Scope</th></tr></thead><tbody>${guide.comparisonRows
          .map((r) => `<tr><td>${escapeHtml(r.option)}</td><td>${escapeHtml(r.bestFor)}</td><td>${escapeHtml(r.typicalScope)}</td></tr>`)
          .join('')}</tbody></table>`
      : '';

    routes.push({
      routePath: `/guides/${guide.slug}`,
      canonicalPath: `/guides/${guide.slug}`,
      title: guide.seoTitle,
      description: guide.metaDescription,
      ogType: 'article',
      includeInSitemap: true,
      priority: '0.8',
      jsonLd: [
        orgSchema,
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: 'Guides', item: `${baseUrl}/guides` },
            { '@type': 'ListItem', position: 3, name: guide.title, item: `${baseUrl}/guides/${guide.slug}` },
          ],
        },
        {
          '@type': 'Article',
          headline: guide.title,
          description: guide.metaDescription,
          datePublished: guide.publishedAt,
          dateModified: guide.updatedAt,
          author: { '@type': 'Person', name: guide.author },
          publisher: { '@id': `${baseUrl}/#organization` },
          image: OG_IMAGE_ABSOLUTE_URL,
          mainEntityOfPage: `${baseUrl}/guides/${guide.slug}`,
        },
        ...(guide.faqs.length > 0
          ? [
              {
                '@type': 'FAQPage',
                mainEntity: guide.faqs.map((f) => ({
                  '@type': 'Question',
                  name: f.question,
                  acceptedAnswer: { '@type': 'Answer', text: f.answer },
                })),
              },
            ]
          : []),
      ],
      bodyHtml: buildShell(`
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a> / ${escapeHtml(guide.title)}</nav>
          <h1>${escapeHtml(guide.title)}</h1>
          <p>Author: ${escapeHtml(guide.author)} · Published: <time datetime="${escapeHtml(guide.publishedAt)}">${escapeHtml(guide.publishedAt)}</time> · Updated: <time datetime="${escapeHtml(guide.updatedAt)}">${escapeHtml(guide.updatedAt)}</time></p>
          <section><h2>Quick Answer</h2><p>${escapeHtml(guide.directAnswer)}</p></section>
          <figure><figcaption>${escapeHtml(guide.photoPlaceholder.caption)}</figcaption></figure>
          ${sectionsHtml}
          ${comparisonHtml}
        </article>
      `),
    });
  }

  // 6. IPTV, Tools, Disclosure, About, FAQ, Status, Legal Pages
  const prices = INITIAL_SETTINGS.iptvPlanPrices;
  const staticPages: Array<{
    path: string;
    canonical?: string;
    title: string;
    desc: string;
    h1: string;
    content: string;
    inSitemap?: boolean;
    priority?: string;
    robots?: string;
  }> = [
    {
      path: '/iptv',
      title: 'M R S IPTV VIP Pass Plans & Setup Support',
      desc: `Compare 1-month ($${prices['1-month']}), 2-month ($${prices['2-month']}), 6-month ($${prices['6-month']}), and 12-month ($${prices['12-month']}) IPTV VIP Pass plans with TiviMate & Smarters setup.`,
      h1: 'M R S IPTV VIP Pass Plans & Device Setup Support',
      content: `<p>Structured 1 ($${prices['1-month']}), 2 ($${prices['2-month']}), 6 ($${prices['6-month']}), and 12 ($${prices['12-month']}) month IPTV VIP Pass options with fulfillment exclusively on <a href="https://shahin-iptv.ai.studio/" rel="noopener noreferrer">https://shahin-iptv.ai.studio/</a>.</p>`,
      inSitemap: true,
      priority: '0.8',
    },
    {
      path: '/tools',
      title: 'Free Tools Hub — ATS, DNS & Writing Utilities | M R S',
      desc: 'Use M R S free client utilities: ATS CV keyword analyzer, live Domain DNS & HTTPS resolver, text proofreader, and service matchmaker.',
      h1: 'Free Technical & Career Utilities Hub',
      content: `<p>Run the ATS CV Keyword Analyzer, live Domain DNS &amp; SSL Checker, Text Proofreader, and Service Matchmaker. Supported transparently by disclosed <a href="/disclosure">sponsored partners</a>.</p>`,
      inSitemap: true,
      priority: '0.8',
    },
    {
      path: '/disclosure',
      title: 'Advertising & Affiliate Disclosure | M R S',
      desc: `Full M R S advertising disclosure explaining our ${SPONSOR_SUPPORT_LINKS.length} clearly labeled rel="sponsored" partner links supporting free user utilities.`,
      h1: 'Advertising & Sponsored Partner Disclosure',
      content: `<p>M R S displays ${SPONSOR_SUPPORT_LINKS.length} labeled sponsored links on Free Tools and About pages using <code>rel="sponsored noopener noreferrer"</code>. Paid partner links never alter technical recommendations or service scopes.</p>`,
      inSitemap: true,
      priority: '0.6',
    },
    {
      path: '/about',
      title: 'About & Direct Contact Desk | M R S',
      desc: `Learn about ${OWNER_NAME}, M R S technical automation & digital operations, Calendly consultation scheduling, and direct support contacts.`,
      h1: 'About M R S Operations & Contact Desk',
      content: `<p>Operated directly by ${escapeHtml(OWNER_NAME)}. Contact via <a href="mailto:${escapeHtml(OWNER_EMAIL)}">${escapeHtml(OWNER_EMAIL)}</a>, phone ${escapeHtml(OWNER_PHONE)}, or WhatsApp (+8801810853282). Official local receiving accounts: bKash Personal (01810853282) and Nagad Personal (01792322734).</p>`,
      inSitemap: true,
      priority: '0.7',
    },
    {
      path: '/contact',
      canonical: '/about',
      title: 'Contact Desk | M R S',
      desc: `Contact ${OWNER_NAME} for M R S technical automation, writing, DNS, or Client ID portal inquiries.`,
      h1: 'Contact M R S Operations Desk',
      content: `<p>Direct contact: <a href="mailto:${escapeHtml(OWNER_EMAIL)}">${escapeHtml(OWNER_EMAIL)}</a> or WhatsApp +8801810853282.</p>`,
      inSitemap: false,
      robots: 'noindex, follow',
    },
    {
      path: '/faq',
      title: 'Frequently Asked Questions — Onboarding & Payments | M R S',
      desc: 'Answers on Client ID & PIN portal access, bKash (01810853282) & Nagad (01792322734) Send Money rules, Payoneer/Skrill, and IPTV delivery.',
      h1: 'Frequently Asked Questions',
      content: `<p>Client IDs (MRS-YYMM-XXXX) and one-time 6-digit PINs are issued on order creation. Bangladesh Send Money accounts: bKash 01810853282, Nagad 01792322734. International: Payoneer, Skrill.</p>`,
      inSitemap: true,
      priority: '0.7',
    },
    {
      path: '/status',
      title: 'System Status & Operational Health | M R S',
      desc: 'Check operational health and service availability across M R S API endpoints, Client Portal, and Free Tools.',
      h1: 'M R S System Status & Availability',
      content: '<p>Live status summary for M R S Client Portal, order intake, and free technical tools.</p>',
      inSitemap: true,
      priority: '0.5',
    },
    {
      path: '/content-policy',
      title: 'Content Policy & Prohibited Services | M R S',
      desc: 'Review M R S acceptable work rules, academic integrity commitments, credential hygiene, and prohibited request guidelines.',
      h1: 'Content Policy & Prohibited Services',
      content: '<p>M R S handles ethical automation, documentation, web configuration, and honest CV formatting only.</p>',
      inSitemap: true,
      priority: '0.5',
    },
    {
      path: '/terms',
      title: 'Terms of Service | M R S',
      desc: 'Read M R S Terms of Service covering milestone scope approval, Mode A/B/C payments, revision limits, and client deliverables.',
      h1: 'M R S Terms of Service',
      content: '<p>Governs quote approvals, Mode A/B/C payment verification rules, revision counts, and Client Portal delivery.</p>',
      inSitemap: true,
      priority: '0.5',
    },
    {
      path: '/privacy',
      title: 'Privacy Policy & Data Isolation | M R S',
      desc: 'How M R S isolates client briefs, salted scrypt PIN hashes, invoices, and deliverables in private Client ID workspaces.',
      h1: 'Privacy Policy & Client Data Isolation',
      content: '<p>Each client workspace is isolated by Client ID and hashed PIN verification with strict access controls.</p>',
      inSitemap: true,
      priority: '0.5',
    },
    {
      path: '/refund',
      title: 'Refund & Cancellation Policy | M R S',
      desc: 'Understand M R S milestone cancellation, Mode A preview protection, and verified remittance refund eligibility rules.',
      h1: 'Refund & Cancellation Policy',
      content: '<p>Refunds apply before execution starts or when verified deliverables fail to match the written agreed scope.</p>',
      inSitemap: true,
      priority: '0.5',
    },
    {
      path: '/acceptable-use',
      title: 'Acceptable Use Policy | M R S',
      desc: 'Permitted usage policy for M R S engineering tools, portal access, API endpoints, and automated utilities.',
      h1: 'Acceptable Use Policy',
      content: '<p>Fair use standards protecting M R S systems, DNS tools, and client privacy.',
      inSitemap: true,
      priority: '0.4',
    },
    {
      path: '/iptv-terms',
      title: 'IPTV Terms & Device Disclaimer | M R S',
      desc: 'Terms covering M R S IPTV VIP Pass activation via shahin-iptv.ai.studio, device setup support, and prepaid Mode C policy.',
      h1: 'IPTV Terms & Player Support Scope',
      content: '<p>IPTV passes follow Mode C prepaid terms and are fulfilled via https://shahin-iptv.ai.studio/.</p>',
      inSitemap: true,
      priority: '0.4',
    },
    {
      path: '/portal',
      title: 'Client Portal | M R S',
      desc: 'Private authenticated Client Portal for viewing M R S orders, payment review status, messages, and deliverables.',
      h1: 'M R S Client Portal',
      content: '<p>Sign in with your Client ID (MRS-YYMM-XXXX) and 6-digit PIN, or register a new workspace, to view only your own orders, payment review statuses, invoices, messages, and approved deliverables. JavaScript is required to authenticate and load private records.</p><p><a href="/services">Browse services</a> · <a href="/faq">Client Portal FAQ</a> · <a href="/contact">Contact support</a></p>',
      inSitemap: false,
      robots: 'noindex, nofollow',
    },
    {
      path: '/request',
      title: 'Request a Service | M R S',
      desc: 'Submit a structured service request or quote inquiry to M R S Services.',
      h1: 'Request a Service or Quote',
      content: '<p>Select a service and submit your project scope to receive a unique reference ID and next steps. JavaScript is required to submit the interactive intake form.</p><p><a href="/services">Browse all services</a></p>',
      inSitemap: false,
      robots: 'noindex, nofollow',
    },
    {
      path: '/payment',
      title: 'Payment Instructions & Proof Review | M R S',
      desc: 'View owner-approved payment instructions and submit transaction evidence for manual review.',
      h1: 'Payment Instructions & Evidence Review',
      content: '<p>Sign in or open your specific order invoice to view approved payment instructions and submit payment evidence for owner verification. JavaScript is required.</p>',
      inSitemap: false,
      robots: 'noindex, nofollow',
    },
    {
      path: '/pay',
      canonical: '/payment',
      title: 'Invoice Payment | M R S',
      desc: 'Submit payment evidence for manual review against an existing M R S invoice.',
      h1: 'Invoice Payment',
      content: '<p>Open your specific invoice link to submit payment evidence for manual review. JavaScript is required.</p>',
      inSitemap: false,
      robots: 'noindex, nofollow',
    },
    {
      path: '/admin',
      title: 'Owner Operations Console | M R S',
      desc: 'Authenticated owner-only console for M R S order, payment, and fulfilment operations.',
      h1: 'Owner Operations Console',
      content: '<p>Owner authentication required. This route is excluded from search indexing.</p>',
      inSitemap: false,
      robots: 'noindex, nofollow',
    },
  ];

  for (const sp of staticPages) {
    routes.push({
      routePath: sp.path,
      canonicalPath: sp.canonical || sp.path,
      title: sp.title,
      description: sp.desc,
      robots: sp.robots,
      includeInSitemap: sp.inSitemap,
      priority: sp.priority,
      jsonLd: [orgSchema, websiteSchema],
      bodyHtml: buildShell(`
        <article>
          <h1>${sp.h1}</h1>
          ${sp.content}
          <p><time datetime="${CATALOG_LAST_UPDATED_ISO}">Last updated: ${CATALOG_LAST_UPDATED_DISPLAY}</time></p>
        </article>
      `),
    });
  }

  return routes;
}

function renderDocument(templateHtml: string, spec: RouteSpec): string {
  const canonicalUrl = `${baseUrl}${spec.canonicalPath === '/' ? '/' : spec.canonicalPath}`;
  const robotsContent =
    spec.robots || 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';

  let html = templateHtml;

  // Replace dynamic head tags safely while preserving top GTM/GA4 tags and bundle assets
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(spec.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(spec.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(robotsContent)}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(spec.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(spec.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${spec.ogType || 'website'}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(OG_IMAGE_ABSOLUTE_URL)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(spec.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(spec.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(OG_IMAGE_ABSOLUTE_URL)}" />`
  );

  // Remove any previous injected route JSON-LD then insert cleanly before </head>
  html = html.replace(/<script id="mrs-route-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');
  const jsonLdScript = `<script id="mrs-route-jsonld" type="application/ld+json">${escapeJsonLd({
    '@context': 'https://schema.org',
    '@graph': spec.jsonLd,
  })}</script>`;
  html = html.replace('</head>', `  ${jsonLdScript}\n  </head>`);

  // Inject route HTML inside #root so non-JS crawlers immediately read semantic HTML
  html = html.replace('<div id="root"></div>', `<div id="root">${spec.bodyHtml}</div>`);

  return html;
}

function main() {
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error(`Cannot pre-render: ${indexHtmlPath} not found. Run vite build first.`);
  }

  const templateHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  const routes = buildRoutes();

  let renderedCount = 0;
  for (const spec of routes) {
    const outHtml = renderDocument(templateHtml, spec);
    if (spec.routePath === '/') {
      fs.writeFileSync(indexHtmlPath, outHtml, 'utf8');
    } else {
      const targetDir = path.join(DIST_DIR, spec.routePath.replace(/^\/+/, ''));
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), outHtml, 'utf8');
    }
    renderedCount += 1;
  }

  // Generate 404.html fallback (still preserves SPA bundle script for dynamic paths like /portal or /order/*)
  const notFoundHtml = renderDocument(templateHtml, {
    routePath: '/404',
    canonicalPath: '/',
    title: 'Page Not Found | M R S',
    description: 'The requested page could not be found on M R S Services.',
    robots: 'noindex, follow',
    includeInSitemap: false,
    jsonLd: [orgSchema],
    bodyHtml: buildShell(`
      <article>
        <h1>Page Not Found</h1>
        <p>The link you requested does not match a static document. Visit our <a href="/">Home page</a>, <a href="/services">Service Catalog</a>, or <a href="/guides">Guides</a>.</p>
      </article>
    `),
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  // Generate dist/sitemap.xml
  const sitemapItems = routes
    .filter((r) => r.includeInSitemap)
    .map((r) => {
      const loc = `${baseUrl}${r.canonicalPath === '/' ? '/' : r.canonicalPath}`;
      return [
        '  <url>',
        `    <loc>${escapeHtml(loc)}</loc>`,
        `    <lastmod>${CATALOG_LAST_UPDATED_ISO}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${r.priority || '0.7'}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapItems}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // Generate dist/robots.txt (allows search engines and AI citation bots explicitly)
  const robotsTxt = [
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /portal',
    'Disallow: /payment',
    'Disallow: /pay',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `[prerender] Built ${renderedCount} static routes, 404.html, sitemap.xml (${routes.filter((r) => r.includeInSitemap).length} URLs), and robots.txt in ${DIST_DIR}`
  );
}

main();
