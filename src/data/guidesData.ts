import { OWNER_NAME } from './siteMetadata';

export interface GuideSection {
  heading: string;
  body: string;
  steps?: string[];
  experienceNotePlaceholder?: string;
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
      'Step-by-step checklist and template to scope AI prompts, Make/n8n workflows, sanitized test inputs, and acceptance rules before ordering.',
    category: 'Automation Guides',
    directAnswer:
      'Start an automation project by documenting the current manual steps, sanitized sample inputs, desired output format, and failure fallback rules. Clear input/output boundaries prevent rework and shorten delivery to 24–48 hours.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-06',
    isTemplate: true,
    photoPlaceholder: {
      alt: 'Workflow diagram placeholder showing sanitized input, processing step, and verified output',
      caption: '[INSERT YOUR OWN WORKFLOW SCREENSHOT OR ARCHITECTURE DIAGRAM HERE]',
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
        experienceNotePlaceholder:
          '[ADD YOUR OWN EXPERIENCE HERE — Share a real anonymised workflow pattern you built and what input bottleneck clients run into most often.]',
      },
      {
        heading: '2. Choose the Right Execution Path',
        body: 'Compare repeatable rule-based scripts against LLM-assisted steps so you only pay for AI inference where flexible classification or synthesis adds genuine value.',
        experienceNotePlaceholder:
          '[ADD YOUR OWN EXPERIENCE HERE — Document any Make, n8n, or Gemini API handoff rules you prefer.]',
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
    ],
    relatedServiceIds: ['S-MRS-01', 'S-MRS-11'],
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
    title: 'ATS-Compliant CV Formatting Checklist',
    seoTitle: 'ATS CV Formatting Checklist | M R S',
    metaDescription:
      'Practical single-column CV checklist comparing ATS parser compatibility, keyword alignment against real job posts, and editable DOCX/PDF delivery.',
    category: 'Career & Writing Guides',
    directAnswer:
      'An ATS-readable resume uses a clean single-column hierarchy, standard section headings, text-selectable PDF and DOCX formats, and exact terminology mapped honestly from your real experience to the target job posting.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-06',
    isTemplate: true,
    photoPlaceholder: {
      alt: 'Annotated single-column ATS resume layout template preview',
      caption: '[INSERT YOUR OWN BEFORE/AFTER ANONYMISED CV LAYOUT SCREENSHOT HERE]',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Structure Rules That Parsers Read Reliably',
        body: 'Applicant Tracking Systems extract plain text left-to-right and top-to-bottom. Complex multi-column tables, decorative text boxes, and image-embedded skills bars frequently break section detection.',
        steps: [
          'Keep contact details in plain selectable body text, not locked inside header images or SVGs.',
          'Use conventional section labels: Experience, Skills, Education, Certifications.',
          'Verify keywords honestly against 1 to 3 real target job descriptions.',
        ],
        experienceNotePlaceholder:
          '[ADD YOUR OWN EXPERIENCE HERE — Mention common parsing errors you spot when auditing client PDFs with the free M R S ATS Checker.]',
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
    ],
    relatedServiceIds: ['S-MRS-06', 'S-MRS-02'],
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
    title: 'Domain DNS, SSL & Gravatar Custom Mapping Guide',
    seoTitle: 'Domain DNS & Gravatar Mapping Guide | M R S',
    metaDescription:
      'Guide template for configuring CNAME/A records, SSL/TLS routing, SPF/DKIM/DMARC mail records, and Gravatar custom domains without breaking email.',
    category: 'Web & Identity Guides',
    directAnswer:
      'Before updating web DNS or mapping a custom domain to Gravatar or Cloudflare, export your active zone file so existing MX, SPF, DKIM, and DMARC records remain intact during cutover.',
    author: OWNER_NAME,
    publishedAt: '2026-12-06',
    updatedAt: '2026-12-06',
    isTemplate: true,
    photoPlaceholder: {
      alt: 'DNS record verification checklist placeholder showing A, CNAME, MX, and TXT records',
      caption: '[INSERT YOUR OWN DNS PROPAGATION TEST SCREENSHOT HERE]',
      width: 1200,
      height: 630,
    },
    sections: [
      {
        heading: '1. Audit Live Records Before Editing',
        body: 'Query live A, MX, NS, and TXT records first so web routing changes do not interrupt transactional or inbox email delivery.',
        steps: [
          'Run a baseline DNS and HTTPS check using the live resolver in /tools.',
          'Keep MX, SPF, DKIM, and DMARC TXT records untouched when adding a CNAME web alias.',
          'Verify HTTPS certificate issuance once TTL propagation settles.',
        ],
        experienceNotePlaceholder:
          '[ADD YOUR OWN EXPERIENCE HERE — Note registrar nuances you have seen with Cloudflare, Namecheap, or GoDaddy CNAME flattening.]',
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
        option: 'Gravatar Custom Domain Mapping',
        bestFor: 'Routing a personal domain or subdomain directly to your Gravatar profile',
        typicalScope: '12–24 hours · Quote ($15–$30)',
        recommendedServiceId: 'S-GRV-03',
      },
    ],
    relatedServiceIds: ['S-MRS-07', 'S-GRV-03'],
    faqs: [
      {
        question: 'Can I test my domain DNS before placing an order?',
        answer:
          'Yes. Use the live Domain & DNS Resolver in /tools to inspect A, MX, SPF/DMARC, and HTTPS status immediately.',
      },
    ],
  },
];
