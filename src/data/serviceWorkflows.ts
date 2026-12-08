import { ServiceItem } from '../types';
import { OWNER_NAME } from './siteMetadata';

export interface ServiceWorkflowGuide {
  audienceSummary: string;
  workflowSteps: { title: string; detail: string }[];
  anonymisedExample: {
    title: string;
    scenario: string;
    outcome: string;
  };
  aiDisclosure: string;
}

export function getServiceWorkflowContent(service: ServiceItem): ServiceWorkflowGuide {
  const id = (service.serviceId || service.id || '').toUpperCase();

  if (id === 'S-MRS-06' || service.slug === 'ats-cv-resume') {
    return {
      audienceSummary:
        'Built for job seekers, engineers, and professionals applying through automated Applicant Tracking Systems (Greenhouse, Lever, Workday, iCIMS) who want strict factual accuracy without fabricated claims.',
      workflowSteps: [
        {
          title: '1. Source Extraction & Brief Review',
          detail: 'Submit your existing CV (PDF/DOCX or text) plus 1–3 target job descriptions. Uploaded files stay private in your Client ID workspace.',
        },
        {
          title: '2. Structured JSON Drafting (AI-Assisted)',
          detail: 'Our backend worker extracts your text and drafts structured JSON sections (Summary, Experience, Skills, Education) strictly constrained to facts you supplied.',
        },
        {
          title: '3. Automated ATS Compatibility Verification',
          detail: 'Output is rendered into a clean single-column layout and checked programmatically: zero tables, zero embedded images, standard fonts, and standard section labels.',
        },
        {
          title: '4. Mandatory Owner Edit & Portal Delivery',
          detail: `${OWNER_NAME} manually reviews line by line, publishes a watermarked preview in Mode A, and unlocks selectable PDF and editable DOCX/Markdown upon payment verification.`,
        },
      ],
      anonymisedExample: {
        title: 'Anonymised Sample Outcome — Backend Engineer CV',
        scenario:
          'Client submitted a two-column designed PDF where dates and TypeScript skills were buried inside graphics boxes ignored by automated parsers.',
        outcome:
          'Rebuilt into a single-column Summary / Experience / Skills / Education hierarchy matching target keywords strictly from prior work history, with editable DOCX + selectable PDF delivered in 24 hours.',
      },
      aiDisclosure: `AI Assistance Disclosure: AI prepares structured resume drafts strictly from supplied facts, and ${OWNER_NAME} manually reviews and approves every CV before delivery.`,
    };
  }

  if (id === 'S-MRS-07' || id === 'S-GRV-03' || service.slug === 'web-setup' || service.slug === 'gravatar-custom-domain') {
    return {
      audienceSummary:
        'Designed for founders, site owners, and professionals updating domain DNS, Cloudflare TLS, email authentication, or Gravatar custom domain routing without risking live email downtime.',
      workflowSteps: [
        {
          title: '1. Delegated Access Setup (No Passwords)',
          detail: 'Provide your domain and registrar name, then grant temporary collaborator or delegated member access—never send root account passwords.',
        },
        {
          title: '2. Full Zone File Export & Rollback Copy',
          detail: 'Before editing any record, we export your complete live DNS zone file and inspect A, CNAME, NS, MX, SPF, DKIM, and DMARC records.',
        },
        {
          title: '3. One-at-a-Time Cutover & Live dig Verification',
          detail: 'Web routing records are applied sequentially while preserving MX and mail authentication TXT entries intact, then verified via live dig queries and HTTPS checks.',
        },
        {
          title: '4. Before/After Verification Report',
          detail: 'You receive a complete before-and-after record snapshot, rollback copy, and TLS verification confirmation directly inside your Client Portal.',
        },
      ],
      anonymisedExample: {
        title: 'Anonymised Sample Outcome — Custom Domain Migration',
        scenario:
          'Client needed a custom domain routed to their web portfolio and Gravatar profile without interrupting Google Workspace transactional mail.',
        outcome:
          'Exported original BIND zone file, updated CNAME/A targets cleanly with Cloudflare proxy verification, preserved MX/SPF/DKIM/DMARC records, and confirmed HTTPS resolution in 20 minutes.',
      },
      aiDisclosure: `Execution Disclosure: DNS and domain configurations are executed manually with deterministic resolver checks by ${OWNER_NAME}; AI never alters your registrar zones.`,
    };
  }

  if (id === 'S-MRS-03' || service.slug === 'website-management') {
    return {
      audienceSummary:
        'Ideal for WordPress and Blogger site owners needing speed remediation, Core Web Vitals hardening, plugin audits, or bug fixes without site breakage.',
      workflowSteps: [
        {
          title: '1. Scoped Ticket & Invited Admin Access',
          detail: 'Share your site URL, issue list, and create a revocable invited WordPress/Blogger user mapped to our operations desk.',
        },
        {
          title: '2. Full Site & Database Backup',
          detail: 'Before modifying any theme, plugin, or XML template, a complete restorable snapshot is recorded.',
        },
        {
          title: '3. Staged Remediation & Core Web Vitals Audit',
          detail: 'Requested fixes, schema/canonical hygiene, and asset optimization are applied carefully and logged.',
        },
        {
          title: '4. Itemized Change Report & Handover',
          detail: 'Receive a concise change log detailing every update, PageSpeed measurement delta, and cleanup step.',
        },
      ],
      anonymisedExample: {
        title: 'Anonymised Sample Outcome — WordPress LCP Optimization',
        scenario:
          'Content site experienced 4.4s mobile Largest Contentful Paint caused by uncached third-party scripts and oversized hero PNG assets.',
        outcome:
          'Took full backup, converted hero imagery to explicit-dimension WebP assets, deferred non-critical scripts, and cut mobile LCP below 2.1s with a full change log.',
      },
      aiDisclosure: `Execution Disclosure: WordPress/Blogger updates and backups are performed manually by ${OWNER_NAME}; optional diagnostic notes are human-reviewed before posting.`,
    };
  }

  if (id === 'S-MRS-04' || service.slug === 'it-support') {
    return {
      audienceSummary:
        'Tailored for individuals and remote workers facing OS slowdowns, driver issues, browser security alerts, or local networking faults.',
      workflowSteps: [
        {
          title: '1. Written Scope & Prepaid Session Booking',
          detail: 'Submit your device OS and exact error symptoms so a clear session boundary and fixed/hourly quote are confirmed.',
        },
        {
          title: '2. Live Supervised Troubleshooting Session',
          detail: 'Join a scheduled guided screen-sharing session where every diagnostic command happens in full view under your supervision.',
        },
        {
          title: '3. Resolution Check & Hardening Notes',
          detail: 'Verify resolved drivers, DNS settings, or OS cleanup before ending the call.',
        },
        {
          title: '4. Follow-Up Summary in Portal',
          detail: 'Access your written post-session recap and preventive maintenance checklist anytime via Client ID & PIN.',
        },
      ],
      anonymisedExample: {
        title: 'Anonymised Sample Outcome — Windows DNS & Slow Boot Repair',
        scenario:
          'Remote developer laptop stalled on startup and dropped local VPN name resolution after an OS feature update.',
        outcome:
          'Diagnosed conflicting startup agent and stale DNS adapter binding over a 45-minute supervised session and uploaded a step-by-step recovery note.',
      },
      aiDisclosure: `Execution Disclosure: Remote IT support is conducted live by ${OWNER_NAME} under direct client supervision; no unattended remote scripts run.`,
    };
  }

  if (id.startsWith('S-GRV-')) {
    return {
      audienceSummary:
        'Built for developers, writers, and remote consultants establishing a consistent public profile, verified email hashes, and cohesive links across WordPress, GitHub, and Slack.',
      workflowSteps: [
        {
          title: '1. Public Profile & Email Hash Intake',
          detail: 'Share your public Gravatar handle/email and portfolio URLs—no WordPress.com passwords are ever requested.',
        },
        {
          title: '2. Cross-Platform Identity & Copy Preparation',
          detail: 'Audit verified social proofs, craft character-limited executive bios, and prepare prioritized link ordering.',
        },
        {
          title: '3. Guided Setup Checklist & Owner Review',
          detail: `${OWNER_NAME} validates formatting, verified badges, and CDN avatar resolution across endpoints.`,
        },
        {
          title: '4. Checklist Delivery & Revision Window',
          detail: 'Final roadmap and bio copy arrive cleanly in your Client Portal with included revisions.',
        },
      ],
      anonymisedExample: {
        title: 'Anonymised Sample Outcome — Engineering Consultant Identity',
        scenario:
          'Independent consultant had mismatched avatars across GitHub and WordPress comments plus an unverified personal domain.',
        outcome:
          'Consolidated primary email hashes, wrote a 148-character role summary, and ordered GitHub, LinkedIn, and portfolio links cleanly.',
      },
      aiDisclosure: `AI Assistance Disclosure: Profile copy drafts may use AI assistance during preparation; ${OWNER_NAME} manually reviews and approves every recommendation.`,
    };
  }

  return {
    audienceSummary:
      'Designed for founders, operators, technical teams, and clients seeking deterministic scope execution, transparent USD/BDT rates, and verified milestone delivery.',
    workflowSteps: [
      {
        title: '1. Order Intake & Written Scope Lock',
        detail: `Submit your brief and files for ${service.name}. You receive an isolated Client ID (MRS-YYMM-XXXX) and one-time 6-digit PIN.`,
      },
      {
        title: '2. Input Audit & Payment Milestone Alignment',
        detail: `We confirm all required client inputs (${(service.clientMustProvide || []).slice(0, 2).join('; ')}) before work starts under Mode ${service.paymentTimingNewClient}.`,
      },
      {
        title: '3. Guided Draft & Owner Quality Review',
        detail: `Every deliverable is prepared against agreed acceptance rules and personally reviewed and edited by ${OWNER_NAME} before reaching you.`,
      },
      {
        title: '4. Client Portal Release & Revision Support',
        detail: `Inspect your milestone deliverable inside /portal (Turnaround SLA: ${service.typicalTurnaround}) with ${service.revisionsIncluded ?? 2} included revisions.`,
      },
    ],
    anonymisedExample: {
      title: `Anonymised Delivery Standard — ${service.name}`,
      scenario: `A client ordered ${service.serviceId} with clear specifications, sanitized sample inputs, and desired output format notes.`,
      outcome: `Delivered structured final files within the ${service.typicalTurnaround} window following owner QA sign-off and itemized summary notes.`,
    },
    aiDisclosure: `AI Assistance Disclosure: AI prepares initial structural drafts or triage notes where helpful, and ${OWNER_NAME} reviews, edits, and approves every deliverable before client release.`,
  };
}
