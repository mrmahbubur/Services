import { INITIAL_SERVICES, INITIAL_SETTINGS } from './servicesData';
import { SPONSOR_SUPPORT_LINKS } from './sponsorsData';

export const SITE_NAME = 'M R S';
export const SITE_TAGLINE = 'Automate. Deliver. Grow.';
export const SITE_FULL_TITLE = 'M R S — Automation, Web, Identity & Digital Services';
export const SITE_DESCRIPTION =
  'Browse M R S technical automation, writing, web setup, ATS CV, Gravatar identity, and IPTV services with clear pricing, Client Portal access, and verified payments.';

export const LIVE_SITE_URL = 'https://mrs-services.ai.studio';
export const OWNER_NAME = INITIAL_SETTINGS.businessDetails.ownerName;
export const OWNER_EMAIL = INITIAL_SETTINGS.ownerEmail;
export const OWNER_PHONE = INITIAL_SETTINGS.phoneNumber || '+8809611056361';
export const OWNER_WHATSAPP = INITIAL_SETTINGS.whatsappNumber;
export const OWNER_LOCATION = INITIAL_SETTINGS.businessDetails.address || 'Dhaka, Bangladesh';
export const HAS_SPONSORED_LINKS = SPONSOR_SUPPORT_LINKS.length > 0;

export const OG_IMAGE_PATH = '/brand/social/mrs_og_v1.png';
export const OG_IMAGE_ABSOLUTE_URL = `${LIVE_SITE_URL}${OG_IMAGE_PATH}`;
export const OG_IMAGE_ALT = 'M R S — Professional Automation & Digital Services';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export const CATALOG_LAST_UPDATED_ISO = '2026-12-23';
export const CATALOG_LAST_UPDATED_DISPLAY = 'December 23, 2026';

export interface CategoryMetaDef {
  slug: string;
  name: 'M R S Services' | 'Gravatar Services' | 'M R S IPTV';
  title: string;
  description: string;
  directAnswer: string;
  audience: string;
  selectionTip: string;
  faqs: { question: string; answer: string }[];
}

export const CATEGORY_DEFINITIONS: CategoryMetaDef[] = [
  {
    slug: 'mrs-services',
    name: 'M R S Services',
    title: 'M R S Services — AI Workflows, IT Support & Web Setup',
    description:
      'Compare M R S technical services: AI automation, technical writing, WordPress management, remote IT troubleshooting, ATS CVs, and DNS setup.',
    directAnswer:
      'M R S Services covers technical engineering, documentation, web infrastructure, remote troubleshooting, and ATS CV structuring across clearly priced hourly, fixed, and quote scopes. Every order runs through a milestone plan with client-isolated deliverables.',
    audience: 'Founders, software teams, professionals, and site owners seeking direct technical execution.',
    selectionTip:
      'Choose Fixed Price items like Advanced ATS CV ($15) or App Store Publishing ($25) for standardized turnarounds, or Request Quote for multi-step automation and CMS retainers.',
    faqs: [
      {
        question: 'How do Mode A, Mode B, and Mode C payment policies differ in M R S Services?',
        answer:
          'Mode A services let eligible clients review a locked preview before settling the invoice. Mode B collects a 50% milestone deposit first, and Mode C requires prepayment for live console sessions or direct provisioning.',
      },
      {
        question: 'Are deliverables tied to a Client ID and PIN?',
        answer:
          'Yes. Every new order generates a unique Client ID (MRS-YYMM-XXXX) and one-time 6-digit PIN so project notes, files, and invoices remain isolated in /portal.',
      },
    ],
  },
  {
    slug: 'gravatar-services',
    name: 'Gravatar Services',
    title: 'Gravatar Identity & Custom Domain Mapping | M R S',
    description:
      'Gravatar digital identity consultation, bio personalization, and custom domain CNAME/TLS mapping services with verified DNS propagation checks.',
    directAnswer:
      'M R S Gravatar Services align your public developer and writer identity across GitHub, WordPress, and Slack using verified email hashes, structured links, and custom domain DNS mapping without altering your email MX records.',
    audience: 'Developers, technical writers, founders, and remote consultants building a unified public profile.',
    selectionTip:
      'Start with Professional Identity Consultation ($25 fixed) for a full link & hash audit, then add Profile Personalization or Custom Domain Mapping if you want domain routing configured.',
    faqs: [
      {
        question: 'Will Custom Domain Mapping affect my business email?',
        answer:
          'No. Web records (CNAME or A) are configured without removing or modifying your existing MX, SPF, DKIM, or DMARC email records.',
      },
    ],
  },
  {
    slug: 'mrs-iptv',
    name: 'M R S IPTV',
    title: 'M R S IPTV VIP Pass Plans & Setup Support',
    description:
      'Compare 1, 2, 6, and 12 month M R S IPTV VIP Pass options with Smart TV, FireStick, Android, iOS, and PC player setup guidance.',
    directAnswer:
      'M R S IPTV provides 1, 2, 6, and 12 month streaming access coordination along with device setup support for Smart TVs, FireStick, Android, iOS, and desktop players. Orders are activated through the dedicated IPTV portal or verified owner desk.',
    audience: 'Households and viewers needing structured player setup assistance for TiviMate, IPTV Smarters Pro, or VLC.',
    selectionTip:
      'New viewers can begin with the 1-month pass to test local ISP routing and player compatibility on their primary screen before extending to 6 or 12 months.',
    faqs: [
      {
        question: 'Which IPTV player apps are supported during setup?',
        answer:
          'Setup guidance covers TiviMate, IPTV Smarters Pro, XCIPTV, GSE Smart IPTV, and VLC across Smart TVs, FireStick, Android, iOS, Windows, and macOS.',
      },
    ],
  },
];

export const VERIFIED_SOCIAL_PROFILES = [
  { label: 'GitHub', shortname: 'github', url: INITIAL_SETTINGS.githubUrl, handle: '@mrmahbubur' },
  { label: 'LinkedIn', shortname: 'linkedin', url: INITIAL_SETTINGS.linkedinUrl, handle: '@mrmahbubur' },
  { label: 'Gravatar', shortname: 'gravatar', url: INITIAL_SETTINGS.gravatarUrl || 'https://gravatar.com/mrxshahin', handle: 'mrxshahin' },
  { label: 'X', shortname: 'twitter', url: INITIAL_SETTINGS.xUrl || 'https://x.com/Mrshahinx', handle: '@Mrshahinx' },
  { label: 'Bluesky', shortname: 'bluesky', url: INITIAL_SETTINGS.blueskyUrl || 'https://bsky.app/profile/mrxshahin.bsky.social', handle: '@mrxshahin.bsky.social' },
  { label: 'WordPress', shortname: 'wordpress', url: INITIAL_SETTINGS.wordpressUrl || 'https://mrxshahin.wordpress.com', handle: 'mrxshahin.wordpress.com' },
].filter((item) => Boolean(item.url));

export function getCatalogStats(services = INITIAL_SERVICES) {
  const activeServices = services.filter((s) => s.active !== false);
  const categoryCounts = CATEGORY_DEFINITIONS.map((cat) => ({
    ...cat,
    count: activeServices.filter((s) => s.category === cat.name).length,
  }));
  return {
    totalServices: activeServices.length,
    totalCategories: CATEGORY_DEFINITIONS.length,
    categoryCounts,
    paymentMethodsCount: INITIAL_SETTINGS.paymentMethods.filter((m) => m.active !== false).length,
  };
}

export function getCategoryBySlug(slug?: string): CategoryMetaDef | undefined {
  if (!slug) return undefined;
  const normalized = slug.toLowerCase().trim();
  return CATEGORY_DEFINITIONS.find(
    (c) =>
      c.slug === normalized ||
      c.name.toLowerCase() === normalized ||
      (normalized.includes('mrs') && !normalized.includes('iptv') && c.slug === 'mrs-services') ||
      (normalized.includes('gravatar') && c.slug === 'gravatar-services') ||
      (normalized.includes('iptv') && c.slug === 'mrs-iptv')
  );
}

export function getCategorySlug(categoryName: string): string {
  const found = CATEGORY_DEFINITIONS.find((c) => c.name === categoryName);
  return found ? found.slug : 'mrs-services';
}
