import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  LIVE_SITE_URL,
  SITE_NAME,
  SITE_FULL_TITLE,
  SITE_DESCRIPTION,
  OG_IMAGE_ABSOLUTE_URL,
  OWNER_NAME,
  OWNER_EMAIL,
  OWNER_PHONE,
  VERIFIED_SOCIAL_PROFILES,
  getCatalogStats,
  getCategoryBySlug,
  CATALOG_LAST_UPDATED_ISO,
} from '../data/siteMetadata';
import { GUIDE_TEMPLATES } from '../data/guidesData';

function upsertMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function upsertLink(rel: string, href: string) {
  let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const RouteSeoManager: React.FC = () => {
  const { pathname, search } = useLocation();
  const { services, reviews } = useApp();

  useEffect(() => {
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const baseUrl = LIVE_SITE_URL.replace(/\/+$/, '');
    const stats = getCatalogStats(services);

    let title = SITE_FULL_TITLE;
    let description = SITE_DESCRIPTION;
    let canonicalUrl = `${baseUrl}${cleanPath === '/' ? '/' : cleanPath}`;
    let robots = 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
    const jsonLd: Record<string, any>[] = [];

    const orgSchema = {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: SITE_NAME,
      legalName: `${SITE_NAME} — Professional Automation & Digital Services`,
      url: `${baseUrl}/`,
      logo: `${baseUrl}/brand/icons/mrs_icon_v1.svg`,
      email: OWNER_EMAIL,
      telephone: OWNER_PHONE,
      founder: { '@type': 'Person', name: OWNER_NAME },
      sameAs: VERIFIED_SOCIAL_PROFILES.map((p) => p.url),
    };

    if (cleanPath === '/') {
      jsonLd.push(orgSchema, {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: `${baseUrl}/`,
        name: SITE_FULL_TITLE,
        description,
        publisher: { '@id': `${baseUrl}/#organization` },
      });
    } else if (cleanPath === '/services' || cleanPath.startsWith('/services/category/')) {
      const slug = cleanPath.startsWith('/services/category/')
        ? cleanPath.replace('/services/category/', '')
        : new URLSearchParams(search).get('cat') || '';
      const cat = getCategoryBySlug(slug);
      const list = cat ? services.filter((s) => s.category === cat.name) : services;

      if (cat) {
        title = cat.title;
        description = cat.description;
        canonicalUrl = `${baseUrl}/services/category/${cat.slug}`;
      } else {
        title = `All ${stats.totalServices} Digital Services | M R S`;
        description = `Compare all ${stats.totalServices} M R S technical, Gravatar identity, and IPTV solutions across ${stats.totalCategories} categories with clear pricing and SLAs.`;
        canonicalUrl = `${baseUrl}/services`;
      }

      jsonLd.push(
        {
          '@type': 'CollectionPage',
          name: title,
          description,
          url: canonicalUrl,
          dateModified: CATALOG_LAST_UPDATED_ISO,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: 'Services', item: `${baseUrl}/services` },
            ...(cat ? [{ '@type': 'ListItem', position: 3, name: cat.name, item: canonicalUrl }] : []),
          ],
        },
        {
          '@type': 'ItemList',
          numberOfItems: list.length,
          itemListElement: list.map((svc, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${baseUrl}/services/${svc.slug || svc.id}`,
            name: svc.name,
          })),
        }
      );
    } else if (cleanPath.startsWith('/services/')) {
      const idOrSlug = cleanPath.replace('/services/', '');
      const svc = services.find(
        (s) => s.slug === idOrSlug || s.id === idOrSlug || s.serviceId?.toUpperCase() === idOrSlug.toUpperCase()
      );
      if (svc) {
        const baseTitle = `${svc.name} | M R S`;
        title = baseTitle.length <= 60 ? baseTitle : `${svc.name.slice(0, 51).trim()} | M R S`;
        const summaryPrefix = `${svc.shortDescription.replace(/\.+$/, '')}, ${svc.typicalTurnaround}, ${svc.rateUSD}. Order at M R S.`;
        description = summaryPrefix.length <= 155 ? summaryPrefix : `${svc.shortDescription.slice(0, 152).trim()}...`.slice(0, 155);
        canonicalUrl = `${baseUrl}/services/${svc.slug || svc.id}`;
        const numericPrice = svc.fixedPriceUSD ?? svc.minPriceUSD;
        const visibleReviews = reviews.filter((r) => r.serviceId === svc.serviceId && r.visible);

        const serviceSchema: Record<string, any> = {
          '@type': 'Service',
          name: svc.name,
          serviceType: svc.category,
          description: svc.shortDescription,
          url: canonicalUrl,
          areaServed: 'Worldwide',
          image: OG_IMAGE_ABSOLUTE_URL,
          provider: { '@id': `${baseUrl}/#organization` },
        };
        if (numericPrice) {
          serviceSchema.offers = {
            '@type': 'Offer',
            price: String(numericPrice),
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
            url: `${baseUrl}/order/${svc.serviceId}`,
          };
        }
        if (visibleReviews.length > 0) {
          const avg = visibleReviews.reduce((acc, r) => acc + r.rating, 0) / visibleReviews.length;
          serviceSchema.aggregateRating = {
            '@type': 'AggregateRating',
            ratingValue: avg.toFixed(1),
            reviewCount: String(visibleReviews.length),
          };
        }

        jsonLd.push(
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Services', item: `${baseUrl}/services` },
              { '@type': 'ListItem', position: 3, name: svc.name, item: canonicalUrl },
            ],
          },
          serviceSchema
        );
        if (svc.faq && svc.faq.length > 0) {
          jsonLd.push({
            '@type': 'FAQPage',
            mainEntity: svc.faq.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          });
        }
      }
    } else if (cleanPath === '/guides' || cleanPath === '/resources') {
      title = `Technical Guides & Resource Templates | M R S`;
      description = `Browse ${GUIDE_TEMPLATES.length} M R S technical guides, comparison tables, and preparation checklists covering automation, ATS CVs, and DNS setup.`;
      canonicalUrl = `${baseUrl}/guides`;
      jsonLd.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: canonicalUrl },
        ],
      });
    } else if (cleanPath.startsWith('/guides/')) {
      const slug = cleanPath.replace('/guides/', '');
      const guide = GUIDE_TEMPLATES.find((g) => g.slug === slug);
      if (guide) {
        title = guide.seoTitle;
        description = guide.metaDescription;
        canonicalUrl = `${baseUrl}/guides/${guide.slug}`;
        jsonLd.push(
          {
            '@type': 'Article',
            headline: guide.title,
            description: guide.metaDescription,
            image: OG_IMAGE_ABSOLUTE_URL,
            author: { '@type': 'Person', name: guide.author },
            publisher: { '@id': `${baseUrl}/#organization` },
            datePublished: guide.publishedAt,
            dateModified: guide.updatedAt,
            mainEntityOfPage: canonicalUrl,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: `${baseUrl}/guides` },
              { '@type': 'ListItem', position: 3, name: guide.title, item: canonicalUrl },
            ],
          }
        );
      }
    } else if (cleanPath === '/about' || cleanPath === '/contact') {
      title = 'About & Contact M R S | Operations Desk';
      description = `Contact ${OWNER_NAME} (${OWNER_EMAIL}) or explore verified Gravatar, GitHub, and LinkedIn profiles for M R S remote technical services.`;
      jsonLd.push(orgSchema, {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'About & Contact', item: canonicalUrl },
        ],
      });
    } else if (cleanPath === '/disclosure' || cleanPath === '/advertising-disclosure') {
      title = 'Advertising & Sponsored Disclosure | M R S';
      description = 'Learn how M R S funds free DNS, ATS, and proofreading utilities through labeled sponsored partner links with editorial independence.';
      canonicalUrl = `${baseUrl}/disclosure`;
    } else if (cleanPath === '/iptv') {
      title = 'M R S IPTV VIP Pass Plans & Setup Support';
      description = 'Compare 1, 2, 6, and 12 month M R S IPTV VIP Pass options with Smart TV, FireStick, Android, iOS, and PC player setup support.';
    } else if (cleanPath === '/tools') {
      title = 'M R S Free Tools Hub — ATS, DNS & Proofreading';
      description = 'Run live ATS resume keyword overlap checks, real domain DNS & HTTPS diagnostics, AI proofreading, and service matching free at M R S.';
    } else if (cleanPath === '/faq') {
      title = 'Frequently Asked Questions | M R S Operations';
      description = 'Answers on M R S Client ID & PIN access, Send Money bKash and Nagad verification, Payoneer/Skrill settlement, and IPTV setup.';
    } else if (cleanPath === '/privacy') {
      title = 'Privacy Policy & Data Isolation | M R S';
      description = 'Read how M R S protects Client IDs, cryptographic PINs, analytics consent, and project files with strict tenant data isolation.';
    } else if (cleanPath === '/terms' || cleanPath === '/legal') {
      title = 'Terms of Service & Agreements | M R S';
      description = 'Review M R S operational engagement scope, Client ID & PIN terms, payment verification rules, and deliverable release agreements.';
    } else if (cleanPath === '/refund') {
      title = 'Refund & Cancellation Policy | M R S';
      description = 'Transparent revision warranty, pre-verification cancellation rules, and IPTV activation policy for M R S services.';
    } else if (cleanPath === '/content-policy' || cleanPath === '/acceptable-use') {
      title = 'Acceptable Use & Content Policy | M R S';
      description = 'Authorized engagement rules and strictly prohibited request types enforced across M R S workflows and automation services.';
    } else if (
      cleanPath === '/admin' ||
      cleanPath.startsWith('/admin/') ||
      cleanPath === '/portal' ||
      cleanPath.startsWith('/portal/') ||
      cleanPath.startsWith('/payment') ||
      cleanPath.startsWith('/pay') ||
      cleanPath.startsWith('/request') ||
      cleanPath.startsWith('/order/')
    ) {
      robots = 'noindex, nofollow';
    }

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', OG_IMAGE_ABSOLUTE_URL);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', OG_IMAGE_ABSOLUTE_URL);
    upsertLink('canonical', canonicalUrl);

    let ldEl = document.getElementById('mrs-route-jsonld') as HTMLScriptElement | null;
    if (jsonLd.length > 0) {
      if (!ldEl) {
        ldEl = document.createElement('script');
        ldEl.id = 'mrs-route-jsonld';
        ldEl.type = 'application/ld+json';
        document.head.appendChild(ldEl);
      }
      ldEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': jsonLd,
      });
    } else if (ldEl) {
      ldEl.remove();
    }
  }, [pathname, search, services, reviews]);

  return null;
};
