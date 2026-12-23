import { OWNER_NAME } from './siteMetadata';

export interface GuideSection {
  heading: string;
  body: string;
  steps?: string[];
  fieldNote?: string;
}

export interface GuideComparisonRow {
  option: string;
  bestFor: string;
  typicalScope: string;
  recommendedServiceId: string;
}

export interface GuideTemplateItem {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  category: string;
  directAnswer: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  isTemplate: boolean;
  photoPlaceholder: {
    alt: string;
    caption: string;
    width: number;
    height: number;
  };
  sections: GuideSection[];
  comparisonRows?: GuideComparisonRow[];
  relatedServiceIds: string[];
  faqs: { question: string; answer: string }[];
}

export const GUIDE_TEMPLATES: GuideTemplateItem[] = [
  {
    slug: 'ai-workflow-scoping-guide',
    title: 'How to Scope an AI & Workflow Automation Project',
    seoTitle: 'AI Workflow Scoping Guide | M R S',
    metaDescription:
      'Step-by-step checklist to scope AI prompts, Make/n8n workflows, admin automation, and CSV rules in 24-48 hours at M R S.',
    category: 'Automation Guides',
    directAnswer:
      'Start an automation, admin ops, or data entry project by documenting manual steps, sanitized sample inputs, desired schema format, and exception fallback rules. Clear input/output boundaries prevent rework and shorten delivery to 24–48 hours.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-23',
    isTemplate: false,
    photoPlaceholder: {
      alt: 'Workflow diagram showing sanitized input, processing step, and verified output',
      caption: 'Reference flow: sanitized input → validation & processing → human-checked output.',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Define the Input and Expected Output Contract',
        body: 'List every tool involved (for example Google Workspace, CSV sheets, WordPress, or webhooks) and provide at least two realistic but sanitized input samples alongside the exact output structure required.',
        steps: [
          'Remove real passwords, secret API keys, and private customer tokens before sharing sample files.',
          'Specify exact output format (JSON, Markdown, CSV columns, or formatted report).',
          'Clarify whether edge cases should pause for human approval or return an exception flag.',
        ],
        fieldNote:
          'Operational note: Providing sanitized sample inputs and an explicit output schema upfront lets M R S scope edge cases and confirm whether a rule-based script or AI-assisted step is the right fit before work begins.',
      },
      {
        heading: '2. Choose the Right Execution Path',
        body: 'Compare repeatable rule-based scripts against LLM-assisted steps so you only pay for AI inference where flexible classification or synthesis adds genuine value.',
        fieldNote:
          'Operational note: M R S defaults to deterministic rules for CSV cleanup, validation, and formatting, reserving API/AI steps for classification, drafting, or unstructured triage with a mandatory human review gate.',
      },
    ],
    comparisonRows: [
      {
        option: 'Rule-Based Automation / Data Normalization',
        bestFor: 'Deterministic CSV cleanup, formatting, schema validation',
        typicalScope: '24–48 hours · Single verified pass',
        recommendedServiceId: 'S-MRS-11',
      },
      {
        option: 'Custom Gemini & Multi-Step Agent Flow',
        bestFor: 'Document triage, classification, structured drafting',
        typicalScope: '24–48 hours · Benchmarked outputs',
        recommendedServiceId: 'S-MRS-01',
      },
      {
        option: 'Executive Admin & Delegated Ops',
        bestFor: 'Inbox triage, calendar routing, recurring SOP blocks',
        typicalScope: 'Daily ongoing · Itemized log',
        recommendedServiceId: 'S-MRS-10',
      },
    ],
    relatedServiceIds: ['S-MRS-01', 'S-MRS-10', 'S-MRS-11', 'S-MRS-15', 'S-MRS-16'],
    faqs: [
      {
        question: 'Should I share live production API keys in my initial quote brief?',
        answer:
          'No. Share sanitized sample payloads during quoting and use revocable scoped tokens only inside the secured execution stage.',
      },
    ],
  },
  {
    slug: 'ats-cv-structure-checklist',
    title: 'ATS-Compliant CV & Technical Writing Checklist',
    seoTitle: 'ATS CV Formatting Checklist | M R S',
    metaDescription:
      'Single-column ATS CV formatting checklist, honest keyword mapping, and technical documentation standards. Delivered in 24-48h.',
    category: 'Career & Writing Guides',
    directAnswer:
      'An ATS-readable resume uses a clean single-column hierarchy, standard headings (Summary, Experience, Skills, Education), text-selectable PDF and DOCX formats, and exact terminology mapped honestly from your supplied history.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-23',
    isTemplate: false,
    photoPlaceholder: {
      alt: 'Annotated single-column ATS resume layout preview',
      caption: 'Reference structure: single-column selectable text with standard section headings.',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Structure Rules That Parsers Read Reliably',
        body: 'Applicant Tracking Systems extract plain text left-to-right and top-to-bottom. Complex multi-column tables, decorative text boxes, and image-embedded skills bars frequently break section detection.',
        steps: [
          'Keep contact details in plain selectable body text, not locked inside header images or SVGs.',
          'Use conventional section labels only: Summary, Experience, Skills, Education.',
          'Never include tables, charts, or skill-rating icons inside an ATS-targeted CV.',
          'Verify keywords honestly against 1 to 3 real target job descriptions.',
        ],
        fieldNote:
          'Operational note: Before rewriting a resume, run the plain text against a target job description in the free M R S ATS Checker (/tools) to spot missing role terminology while keeping all claims strictly faithful to your actual history.',
      },
      {
        heading: '2. Brief-to-Draft Technical Documentation Standards',
        body: 'For technical writing, developer manuals, and API references, keep code blocks, endpoints, and CLI flags untouched while standardizing headings and terminology.',
        steps: [
          'Supply existing spec drafts, endpoints, or screenshots in Markdown or plain text.',
          'All drafts are prepared cleanly and reviewed by Md. Mahbubur Rahman before client delivery.',
        ],
      },
    ],
    comparisonRows: [
      {
        option: 'Free Automated ATS Keyword Overlap Check',
        bestFor: 'Quickly checking term coverage against one job description',
        typicalScope: 'Instant self-serve utility at /tools',
        recommendedServiceId: 'S-MRS-06',
      },
      {
        option: 'Owner-Engineered ATS CV Rewrite ($15 Fixed)',
        bestFor: 'Full structural rewrite in selectable PDF + editable Word DOCX',
        typicalScope: '24–48 hours · 2 revisions included',
        recommendedServiceId: 'S-MRS-06',
      },
      {
        option: 'Technical Writing & Documentation',
        bestFor: 'API reference guides, manuals, and stakeholder proofreading',
        typicalScope: '2–4 business days · Brief-to-draft review',
        recommendedServiceId: 'S-MRS-02',
      },
    ],
    relatedServiceIds: ['S-MRS-06', 'S-MRS-02', 'S-MRS-17'],
    faqs: [
      {
        question: 'Does ATS restructuring invent job metrics or skills?',
        answer:
          'Never. Every date, employer, credential, and achievement stays strictly faithful to the history you supply.',
      },
    ],
  },
  {
    slug: 'domain-dns-gravatar-mapping-guide',
    title: 'How to Export DNS Zone Files & Map Gravatar Domains Safely',
    seoTitle: 'DNS Zone Export & Gravatar Guide | M R S',
    metaDescription:
      'How to export a DNS zone file before changing nameservers, protect MX/SPF/DKIM/DMARC mail, and verify CNAME mapping with dig.',
    category: 'Web & Identity Guides',
    directAnswer:
      'Before updating web DNS, changing nameservers, or mapping a custom domain to Gravatar or Cloudflare, always export the complete zone file first so existing MX, SPF, DKIM, and DMARC records remain intact during cutover.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-23',
    isTemplate: false,
    photoPlaceholder: {
      alt: 'DNS record verification checklist showing A, CNAME, MX, and TXT records',
      caption: 'Reference checklist: export zone file first, preserve MX/SPF/DKIM/DMARC, verify live.',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Export Zone File & Use Delegated Access Only',
        body: 'Query live A, MX, NS, and TXT records and export a rollback copy of your DNS zone file first. Never share root registrar passwords—use delegated registrar collaborator access instead.',
        steps: [
          'Run a baseline DNS and HTTPS check using the live resolver in /tools or dig.',
          'Export the complete BIND zone file before making a single edit so instant rollback is possible.',
          'Preserve MX, SPF, DKIM, and DMARC TXT records when adding A or CNAME records.',
          'Make one DNS change at a time and confirm propagation + TLS/SSL status before proceeding.',
        ],
        fieldNote:
          'Operational note: Check whether your DNS provider flattens apex CNAME records or applies proxy toggling (for example Cloudflare orange-cloud mode) before updating verification records so SSL validation and email routing stay intact.',
      },
    ],
    comparisonRows: [
      {
        option: 'Web Setup, DNS & Mail Hygiene',
        bestFor: 'Full domain setup, Cloudflare SSL, SPF/DKIM/DMARC setup',
        typicalScope: '12–24 hours · Hourly (~$18/hr)',
        recommendedServiceId: 'S-MRS-07',
      },
      {
        option: 'Gravatar Identity Consultation',
        bestFor: 'Cross-platform developer identity audit & hash linkage',
        typicalScope: '24 hours · $25 fixed',
        recommendedServiceId: 'S-GRV-01',
      },
      {
        option: 'Gravatar Profile Personalization',
        bestFor: 'Bio copy, palette alignment, verified link hierarchy',
        typicalScope: '24 hours · Quote ($10–$20)',
        recommendedServiceId: 'S-GRV-02',
      },
      {
        option: 'Gravatar Custom Domain Mapping',
        bestFor: 'Routing a personal domain or subdomain directly to your Gravatar profile',
        typicalScope: '12–24 hours · Quote ($15–$30)',
        recommendedServiceId: 'S-GRV-03',
      },
    ],
    relatedServiceIds: ['S-MRS-07', 'S-MRS-14', 'S-GRV-01', 'S-GRV-02', 'S-GRV-03'],
    faqs: [
      {
        question: 'Can I test my domain DNS before placing an order?',
        answer:
          'Yes. Use the live Domain & DNS Resolver in /tools to inspect A, MX, SPF/DMARC, and HTTPS status immediately.',
      },
    ],
  },
  {
    slug: 'wordpress-management-app-publishing-checklist',
    title: 'WordPress Maintenance, Remote IT & App Store Release Checklist',
    seoTitle: 'WordPress, IT & App Release Guide | M R S',
    metaDescription:
      'Checklist for invited WordPress admin backups, Core Web Vitals fixes, remote IT session hygiene, and Google Play/App Store releases.',
    category: 'Systems & Publishing Guides',
    directAnswer:
      'Safe website maintenance, remote IT troubleshooting, and app store publishing follow three rules: create a full backup before touching live state, use revocable invited access rather than permanent passwords, and capture a clear change log after release.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-23',
    isTemplate: false,
    photoPlaceholder: {
      alt: 'WordPress backup, Core Web Vitals audit, and App Store release compliance checklist',
      caption: 'Reference flow: baseline backup → invited role access → logged release verification.',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Pre-Change Backups & Invited Access',
        body: 'For WordPress or Blogger maintenance, grant a temporary invited Administrator/Editor account that can be revoked right after handoff, and take a complete database + theme snapshot prior to plugin or SEO changes.',
        steps: [
          'Invite the operations email instead of sharing master hosting passwords.',
          'Capture baseline LCP, CLS, and broken-link diagnostics before optimizing.',
          'Log every plugin update, snippet edit, or store policy form change for your handover report.',
        ],
      },
      {
        heading: '2. App Store & Remote IT Diagnostics Prep',
        body: 'Prepare signed release bundles (AAB/IPA), privacy policy URLs, Data Safety disclosures, or exact OS error screenshots before booking live execution.',
        steps: [
          'Link live /privacy and /terms URLs on every Google Play and App Store listing.',
          'For remote IT sessions, close sensitive banking/private tabs and review the written session scope first.',
        ],
      },
    ],
    comparisonRows: [
      {
        option: 'Website Management (Blogger/WordPress)',
        bestFor: 'Backups, Core Web Vitals speed, on-page schema, bug fixes',
        typicalScope: '24–72 hours · $30–$60/hr',
        recommendedServiceId: 'S-MRS-03',
      },
      {
        option: 'Remote IT Support & Troubleshooting',
        bestFor: 'Supervised screen diagnostics, OS cleanup, DNS/network repair',
        typicalScope: 'Within 2–6 hours · $25–$50/hr',
        recommendedServiceId: 'S-MRS-04',
      },
      {
        option: 'App Store Publishing',
        bestFor: 'Google Play Console & Apple App Store AAB/IPA compliance',
        typicalScope: '24–48 hours · $25 fixed',
        recommendedServiceId: 'S-MRS-05',
      },
    ],
    relatedServiceIds: ['S-MRS-03', 'S-MRS-04', 'S-MRS-05', 'S-MRS-13', 'S-MRS-18'],
    faqs: [
      {
        question: 'Do I need to share my primary hosting or developer password?',
        answer:
          'No. Always use invited collaborator roles on WordPress, Google Play Console, or App Store Connect.',
      },
    ],
  },
  {
    slug: 'digital-design-learning-delivery-guide',
    title: 'Design Brief, Coaching, Curriculum & Streaming Setup Guide',
    seoTitle: 'Design, Coaching & Learning Guide | M R S',
    metaDescription:
      'How to prepare brand copy for SVG design, CS tutoring syllabi, curated learning roadmaps, and IPTV player device setup.',
    category: 'Creative & Learning Guides',
    directAnswer:
      'Get faster creative, tutoring, and setup outcomes by supplying exact brand text and target dimensions upfront, listing specific course milestones for coaching or roadmaps, and naming your exact smart TV or mobile player app.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-23',
    isTemplate: false,
    photoPlaceholder: {
      alt: 'Creative brief, syllabus milestones, and device player compatibility overview',
      caption: 'Reference checklist: finalized copy & dimensions, milestone goals, and device specs.',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Graphics & Study Curriculum Scoping',
        body: 'Specify exact display dimensions, SVG vs PNG/PDF print exports, and finalized copy before layout starts. For tutoring or learning packs, note your weekly study hours and target syllabus goals.',
        steps: [
          'Provide exact approved headline copy and hex color references if available.',
          'List current programming/course level and weekly schedule for tailored lesson plans.',
          'Verify all external learning URLs remain live before final handover.',
        ],
      },
    ],
    comparisonRows: [
      {
        option: 'Peer & Subject Tutoring',
        bestFor: '1-on-1 React/Node, CS algorithms, and guided debugging',
        typicalScope: 'Scheduled · ~$16/hr',
        recommendedServiceId: 'S-MRS-08',
      },
      {
        option: 'Graphics Design',
        bestFor: 'SVG logos, banners, social kits, print-ready PDFs',
        typicalScope: '24–48 hours · ~$15/hr',
        recommendedServiceId: 'S-MRS-09',
      },
      {
        option: 'Online Learning Resources',
        bestFor: 'Custom weekly syllabi, curated links, practice quizzes',
        typicalScope: '3–5 business days · $20–$40/hr',
        recommendedServiceId: 'S-MRS-12',
      },
      {
        option: 'M R S IPTV VIP Pass',
        bestFor: '1–12 month passes with TiviMate/Smarters setup help',
        typicalScope: '15–30 min verification',
        recommendedServiceId: 'S-IPTV-01',
      },
    ],
    relatedServiceIds: ['S-MRS-08', 'S-MRS-09', 'S-MRS-12', 'S-IPTV-01'],
    faqs: [
      {
        question: 'Are source design files included after payment verification?',
        answer:
          'Yes. Editable SVG vector files and high-resolution PNG/PDF assets unlock upon verification.',
      },
    ],
  },
];

export function getGuideForService(serviceIdOrSlug?: string): GuideTemplateItem {
  if (!serviceIdOrSlug) return GUIDE_TEMPLATES[0];
  const target = serviceIdOrSlug.trim().toLowerCase();
  const matched = GUIDE_TEMPLATES.find((g) =>
    g.relatedServiceIds.some((id) => id.toLowerCase() === target) ||
    g.comparisonRows?.some((row) => row.recommendedServiceId.toLowerCase() === target)
  );
  if (matched) return matched;
  if (target.includes('cv') || target.includes('writing')) return GUIDE_TEMPLATES[1];
  if (target.includes('dns') || target.includes('gravatar') || target.includes('web-setup')) return GUIDE_TEMPLATES[2];
  if (target.includes('wordpress') || target.includes('management') || target.includes('it-support') || target.includes('app-store')) {
    return GUIDE_TEMPLATES[3] || GUIDE_TEMPLATES[0];
  }
  if (target.includes('design') || target.includes('tutoring') || target.includes('learning') || target.includes('iptv')) {
    return GUIDE_TEMPLATES[4] || GUIDE_TEMPLATES[0];
  }
  return GUIDE_TEMPLATES[0];
}

