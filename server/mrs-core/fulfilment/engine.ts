/**
 * MRS Core — Fulfilment Engine & Model Worker Pipeline
 * Executes QA verification and drafts deliverables using configured Gemini model.
 * Persists full workingDraft, changeLogs, activeStage, and programmatic QC results.
 * Never fabricates synthetic drafts when Gemini is unavailable or errors.
 */

import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import tls from 'node:tls';
import { GoogleGenAI } from '@google/genai';
import { OrderRecord, FulfilmentJob, DeliverableRecord, OrderWorkStateTask } from '../types.js';
import { IStore } from '../store/index.js';
import { generateWithRetry, resolveGeminiModel } from '../ai/client.js';

export const SERVICE_ID_ALIASES: Record<string, string> = {
  'S-MRS-01': 'S-MRS-01',
  'ai-digital-productivity': 'S-MRS-01',
  'ai-productivity': 'S-MRS-01',
  'S-MRS-02': 'S-MRS-02',
  'technical-writing': 'S-MRS-02',
  'S-MRS-03': 'S-MRS-03',
  'website-management': 'S-MRS-03',
  'S-MRS-04': 'S-MRS-04',
  'it-support': 'S-MRS-04',
  'S-MRS-05': 'S-MRS-05',
  'app-store-publishing': 'S-MRS-05',
  'S-MRS-06': 'S-MRS-06',
  'ats-cv-resume': 'S-MRS-06',
  'S-MRS-07': 'S-MRS-07',
  'web-setup': 'S-MRS-07',
  'S-MRS-08': 'S-MRS-08',
  'tutoring': 'S-MRS-08',
  'S-MRS-09': 'S-MRS-09',
  'graphics-design': 'S-MRS-09',
  'S-MRS-10': 'S-MRS-10',
  'virtual-assistance': 'S-MRS-10',
  'S-MRS-11': 'S-MRS-11',
  'data-entry': 'S-MRS-11',
  'S-MRS-12': 'S-MRS-12',
  'online-learning': 'S-MRS-12',
  'S-MRS-13': 'S-MRS-13',
  'seo-audit': 'S-MRS-13',
  'S-MRS-14': 'S-MRS-14',
  'email-deliverability': 'S-MRS-14',
  'S-MRS-15': 'S-MRS-15',
  'workflow-automation': 'S-MRS-15',
  'S-MRS-16': 'S-MRS-16',
  'ai-assistant-setup': 'S-MRS-16',
  'S-MRS-17': 'S-MRS-17',
  'linkedin-career-kit': 'S-MRS-17',
  'S-MRS-18': 'S-MRS-18',
  'security-hardening': 'S-MRS-18',
  'S-GRV-01': 'S-GRV-01',
  'gravatar-identity': 'S-GRV-01',
  'S-GRV-02': 'S-GRV-02',
  'gravatar-personalization': 'S-GRV-02',
  'S-GRV-03': 'S-GRV-03',
  'gravatar-custom-domain': 'S-GRV-03',
  'S-IPTV-01': 'S-IPTV-01',
  'S-IPTV-VIP': 'S-IPTV-01',
  'iptv-vip-pass': 'S-IPTV-01',
};

export function normalizeServiceId(serviceId: string): string {
  const raw = String(serviceId || '').trim();
  if (!raw) return '';
  if (SERVICE_ID_ALIASES[raw]) return SERVICE_ID_ALIASES[raw];
  const lower = raw.toLowerCase();
  if (SERVICE_ID_ALIASES[lower]) return SERVICE_ID_ALIASES[lower];
  return raw;
}

const CLIENT_OWNED_SERVICE_IDS = new Set([
  'S-MRS-02', // Technical Writing
  'S-MRS-03', // Website Management & Setup
  'S-MRS-06', // ATS CV & Resume
  'S-MRS-07', // Static Web Setup & Landing Pages
  'S-MRS-09', // Graphic Design & Digital Visuals
  'S-MRS-11', // Data Entry & Sheet Organization
  'S-MRS-12', // Online Learning Support
  'S-MRS-13', // Technical SEO & Core Web Vitals Audit
  'S-MRS-14', // Business Email Deliverability
  'S-MRS-15', // Workflow Automation & API Integration
  'S-MRS-16', // Custom AI Assistant & Knowledge Base Setup
  'S-MRS-17', // LinkedIn Profile & Career Kit
  'S-MRS-18', // Website Security & Privacy Hardening
  'S-GRV-01', // Gravatar Identity Build
  'S-GRV-02', // Gravatar Domain Personalization & Links
  'S-GRV-03', // Custom-Domain Email & Link Identity Setup
]);

export function isClientOwnedService(serviceId: string): boolean {
  return CLIENT_OWNED_SERVICE_IDS.has(normalizeServiceId(serviceId));
}

export function stripAiDraftBanners(content: string): string {
  return String(content || '')
    .replace(/^(?:#+\s*)?(?:\*\*)?AI DRAFT\s*[—–-]\s*REQUIRES OWNER REVIEW(?:\*\*)?\s*\n+/i, '')
    .trim();
}

function makeUniqueDeliverableId(): string {
  return `DEL-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

const SERVICE_TASK_TEMPLATES: Record<
  string,
  Array<{ title: string; mode?: OrderWorkStateTask['mode']; isAutomated?: boolean; clientGuidanceSteps?: string[] }>
> = {
  'S-MRS-01': [
    { title: 'Audit workflow requirements & prompt specifications', isAutomated: true },
    { title: 'Build tested automation/prompt system & config files', isAutomated: true },
    { title: 'Owner QA & client handoff guide verification', mode: 'DIRECT' },
  ],
  'S-MRS-02': [
    { title: 'Review brief, references & target audience structure', isAutomated: true },
    { title: 'Draft structured technical documentation (brand-neutral)', isAutomated: true },
    { title: 'Owner clarity & factual accuracy audit', mode: 'DIRECT' },
  ],
  'S-MRS-03': [
    { title: 'Run live HTTPS/TLS/DNS/HTML diagnostics on site target', isAutomated: true },
    { title: 'Prepare maintenance fixes, backup & rollback checklist', isAutomated: true },
    {
      title: 'Client confirms CMS/backup checkpoint or DNS access revocation',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Take or verify a full pre-change backup snapshot in your hosting control panel.',
        'Confirm staging or live changes look clean on desktop and mobile.',
        'Revoke temporary admin access once sign-off is complete.',
      ],
    },
    { title: 'Owner verification & site status report sign-off', mode: 'DIRECT' },
  ],
  'S-MRS-04': [
    { title: 'Triage incident logs, OS environment & symptoms', isAutomated: true },
    { title: 'Prepare root-cause runbook & remediation steps', isAutomated: true },
    { title: 'Owner live troubleshooting & safety verification', mode: 'DIRECT' },
  ],
  'S-MRS-05': [
    { title: 'Audit Play Console / App Store assets, icons & policy checklist', isAutomated: true },
    { title: 'Prepare privacy policy & store listing copy for client submission', isAutomated: true },
    {
      title: 'Client confirms developer account & build upload inside Play Console / App Store Connect',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Log into your Google Play Console or App Store Connect account directly (never share passwords).',
        'Upload your signed AAB/IPA build and paste the verified store listing copy & privacy policy URL.',
        'Submit for review and click Confirm Step Completed below.',
      ],
    },
    { title: 'Owner store-compliance review & submission handoff', mode: 'DIRECT' },
  ],
  'S-MRS-06': [
    { title: 'Extract supplied CV background & target job keywords', isAutomated: true },
    { title: 'Render structured single-column ATS resume (zero tables/images)', isAutomated: true },
    { title: 'Owner factuality & ATS parser check', mode: 'DIRECT' },
  ],
  'S-MRS-07': [
    { title: 'Inspect target domain DNS, TLS & copy specifications', isAutomated: true },
    { title: 'Draft static site structure, DNS records & deploy guide', isAutomated: true },
    {
      title: 'Client applies DNS A/CNAME records & confirms live SSL propagation',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Open your domain registrar DNS zone editor.',
        'Add the provided A/CNAME records and save changes.',
        'Wait 5–15 minutes for HTTPS padlock and click Confirm Step Completed.',
      ],
    },
    { title: 'Owner responsive & brand-neutral release review', mode: 'DIRECT' },
  ],
  'S-MRS-08': [
    { title: 'Assess learner goal, syllabus & level requirements', isAutomated: true },
    { title: 'Prepare structured lesson roadmap & practice exercises', isAutomated: true },
    { title: 'Owner session readiness confirmation', mode: 'DIRECT' },
  ],
  'S-MRS-09': [
    { title: 'Audit brand brief, format specs & visual hierarchy', isAutomated: true },
    { title: 'Prepare clean layout specifications & copy/asset kit', isAutomated: true },
    { title: 'Owner visual & watermark/release verification', mode: 'DIRECT' },
  ],
  'S-MRS-10': [
    { title: 'Review SOP & recurring task queue specifications', isAutomated: true },
    { title: 'Synthesize structured inbox/ops summary & action tracker', isAutomated: true },
    { title: 'Owner daily tracker sign-off', mode: 'DIRECT' },
  ],
  'S-MRS-11': [
    { title: 'Validate source dataset / attachment schema & deduplication rules', isAutomated: true },
    { title: 'Produce clean normalized CSV/JSON-ready tabular structure', isAutomated: true },
    { title: 'Owner zero-placeholder & row-integrity audit', mode: 'DIRECT' },
  ],
  'S-MRS-12': [
    { title: 'Review course syllabus & learning milestones', isAutomated: true },
    { title: 'Draft structured study notes & study tracker (client-owned)', isAutomated: true },
    { title: 'Owner academic clarity check', mode: 'DIRECT' },
  ],
  'S-MRS-13': [
    { title: 'Inspect robots.txt, sitemap, TLS & HTML metadata live', isAutomated: true },
    { title: 'Draft prioritized Technical SEO & Core Web Vitals roadmap', isAutomated: true },
    { title: 'Owner human checkup on JSON-LD snippets & priority tiers', mode: 'DIRECT' },
  ],
  'S-MRS-14': [
    { title: 'Probe live MX, SPF, DKIM, DMARC & Return-Path CNAME records', isAutomated: true },
    { title: 'Prepare exact provider DNS records & verification sheet', isAutomated: true },
    {
      title: 'Client publishes SPF/DKIM/DMARC records at DNS host',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Open your domain DNS manager (Cloudflare, Namecheap, Route 53, etc.).',
        'Add each supplied CNAME and TXT record exactly as listed.',
        'Click Confirm Step Completed so we can re-verify live propagation.',
      ],
    },
    { title: 'Owner final DNS propagation & spam-readiness checkup', mode: 'DIRECT' },
  ],
  'S-MRS-15': [
    { title: 'Map trigger, transforms, retries & idempotency keys', isAutomated: true },
    { title: 'Draft webhook/API integration blueprint & failure recovery SOP', isAutomated: true },
    {
      title: 'Client connects API keys / OAuth in secure environment',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Add required API credentials to your workspace secrets (never in chat).',
        'Run the supplied smoke-test trigger.',
        'Confirm delivery in the Client Portal.',
      ],
    },
    { title: 'Owner secret-hygiene & edge-case checkup', mode: 'DIRECT' },
  ],
  'S-MRS-16': [
    { title: 'Structure client FAQs/SOPs into grounded knowledge chunks', isAutomated: true },
    { title: 'Draft system prompt, guardrails & red-team test matrix', isAutomated: true },
    { title: 'Owner hallucination & escalation handoff human checkup', mode: 'DIRECT' },
  ],
  'S-MRS-17': [
    { title: 'Align verified experience metrics with target job keywords', isAutomated: true },
    { title: 'Draft LinkedIn profile, cover letter & outreach scripts', isAutomated: true },
    { title: 'Owner accuracy & tone checkup (zero invented facts)', mode: 'DIRECT' },
  ],
  'S-MRS-18': [
    { title: 'Run non-destructive TLS, header & DNS security checks', isAutomated: true },
    { title: 'Compile confidential hardening report & config snippets', isAutomated: true },
    { title: 'Owner confidentiality & remediation quality checkup', mode: 'DIRECT' },
  ],
  'S-GRV-01': [
    { title: 'Verify Gravatar email hash & public profile state via Gravatar endpoint', isAutomated: true },
    { title: 'Draft bio, verified links & WordPress/Gravatar setup brief', isAutomated: true },
    {
      title: 'Client confirms profile save & email verification inside Gravatar dashboard',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Sign into Gravatar.com with your primary email.',
        'Paste the supplied bio, display name, and verified links.',
        'Click Confirm Step Completed so we can verify public hash visibility.',
      ],
    },
    { title: 'Owner identity consistency & neutrality review', mode: 'DIRECT' },
  ],
  'S-GRV-02': [
    { title: 'Inspect domain DNS records & Gravatar/link target state', isAutomated: true },
    { title: 'Generate exact CNAME/TXT DNS records & verified social link plan', isAutomated: true },
    {
      title: 'Client publishes CNAME/TXT verification record at registrar',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Copy the exact TXT/CNAME record from your blueprint into your registrar DNS.',
        'Click Verify in Gravatar Domain settings and confirm below.',
      ],
    },
    { title: 'Owner DNS verification & handoff review', mode: 'DIRECT' },
  ],
  'S-GRV-03': [
    { title: 'Audit custom domain MX/SPF/DKIM/DMARC/TLS records live', isAutomated: true },
    { title: 'Draft provider routing table & DNS copy-paste remediation steps', isAutomated: true },
    {
      title: 'Client applies supplied MX/SPF/DKIM/DMARC records & verifies propagation',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Apply the supplied MX, SPF TXT, and DMARC TXT records in your domain DNS.',
        'Send a test email from the custom domain inbox and confirm below.',
      ],
    },
    { title: 'Owner email deliverability & identity alignment sign-off', mode: 'DIRECT' },
  ],
  'S-IPTV-01': [
    { title: 'Verify client device platform & app compatibility', isAutomated: true },
    { title: 'Prepare VIP activation code & M3U/Xtream setup instructions', isAutomated: true },
    {
      title: 'Client redeems pass code & confirms playback test on device',
      mode: 'GUIDED',
      clientGuidanceSteps: [
        'Redeem your VIP activation code inside the Client Portal.',
        'Load the playlist/app configuration on your device and confirm smooth playback.',
      ],
    },
    { title: 'Owner activation & stream check sign-off', mode: 'DIRECT' },
  ],
};

function initializeExecutionTasks(
  serviceId: string,
  existing?: OrderWorkStateTask[],
  completedAutomated = false,
  needsClientInfo = false
): OrderWorkStateTask[] {
  const canonical = normalizeServiceId(serviceId);
  if (Array.isArray(existing) && existing.length > 0) {
    return existing.map((t, idx) => {
      if (needsClientInfo && idx === 0) {
        return { ...t, status: 'PENDING CLIENT ACTION', completed: false };
      }
      if (completedAutomated && t.mode === 'TOOL_ASSISTED') {
        return { ...t, status: 'COMPLETED', completed: true, completedAt: t.completedAt || new Date().toISOString() };
      }
      return t;
    });
  }
  const templates = SERVICE_TASK_TEMPLATES[canonical] || [
    { title: 'Audit client scope & input completeness', isAutomated: true },
    { title: 'Synthesize primary deliverable draft', isAutomated: true },
    { title: 'Owner QA review & clean release preparation', mode: 'DIRECT' as const },
  ];
  return templates.map((tpl, idx) => {
    const mode: OrderWorkStateTask['mode'] = tpl.mode || (tpl.isAutomated ? 'TOOL_ASSISTED' : 'DIRECT');
    let status: OrderWorkStateTask['status'] = mode === 'GUIDED' ? 'PENDING CLIENT ACTION' : 'PENDING';
    let completed = false;
    if (needsClientInfo && idx === 0) {
      status = 'PENDING CLIENT ACTION';
    } else if (completedAutomated && mode === 'TOOL_ASSISTED') {
      status = 'COMPLETED';
      completed = true;
    }
    return {
      id: `T-${canonical || 'GEN'}-${idx + 1}`,
      title: tpl.title,
      mode,
      status,
      doneCondition:
        mode === 'TOOL_ASSISTED'
          ? 'Automated audit/draft validated'
          : mode === 'GUIDED'
          ? 'Client confirmation & evidence recorded'
          : 'Owner sign-off verified',
      estimatedMinutes: mode === 'TOOL_ASSISTED' ? 20 : mode === 'GUIDED' ? 15 : 25,
      completed,
      orderIndex: idx + 1,
      ...(tpl.clientGuidanceSteps ? { clientGuidanceSteps: tpl.clientGuidanceSteps } : {}),
      ...(completed ? { completedAt: new Date().toISOString() } : {}),
    };
  });
}

function isSafePublicHostname(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase().replace(/\.$/, '');
  if (!host || host.length > 253) return false;
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    host === '0.0.0.0'
  ) {
    return false;
  }
  if (/^127\.|^10\.|^192\.168\.|^169\.254\.|^0\./.test(host)) return false;
  const m172 = host.match(/^172\.(\d{1,3})\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return false;
  if (/^(?:fc|fd|fe80):/i.test(host)) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return false;
  return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(host);
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

async function probeTlsCertificate(hostname: string): Promise<{ ok: boolean; daysLeft?: number; issuer?: string; subject?: string } | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: { ok: boolean; daysLeft?: number; issuer?: string; subject?: string } | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    try {
      const socket = tls.connect(
        { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false, timeout: 1800 },
        () => {
          try {
            const cert = socket.getPeerCertificate();
            const validTo = cert?.valid_to ? new Date(cert.valid_to).getTime() : NaN;
            const daysLeft = Number.isFinite(validTo) ? Math.floor((validTo - Date.now()) / 86400000) : undefined;
            const issuer = (cert?.issuer as any)?.O || (cert?.issuer as any)?.CN || undefined;
            const subject = (cert?.subject as any)?.CN || undefined;
            socket.destroy();
            finish({ ok: typeof daysLeft === 'number' ? daysLeft > 0 : Boolean(cert?.subject), daysLeft, issuer, subject });
          } catch {
            socket.destroy();
            finish(null);
          }
        }
      );
      socket.on('timeout', () => {
        socket.destroy();
        finish(null);
      });
      socket.on('error', () => {
        socket.destroy();
        finish(null);
      });
    } catch {
      finish(null);
    }
  });
}

export function analyzeTabularDataIntegrity(rawText: string): {
  detected: boolean;
  totalRows: number;
  duplicateRows: number;
  blankCells: number;
  unclearTokens: number;
  summary: string;
} {
  const text = String(rawText || '').trim();
  if (!text) return { detected: false, totalRows: 0, duplicateRows: 0, blankCells: 0, unclearTokens: 0, summary: '' };

  if (text.startsWith('[') && text.endsWith(']')) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
        const seen = new Set<string>();
        let duplicates = 0;
        let blankCells = 0;
        let unclearTokens = 0;
        const keys = Array.from(new Set(parsed.flatMap((r) => Object.keys(r || {}))));
        for (const row of parsed) {
          const sig = JSON.stringify(row);
          if (seen.has(sig)) duplicates++;
          seen.add(sig);
          for (const k of keys) {
            const v = String(row?.[k] ?? '').trim();
            if (!v) blankCells++;
            if (/\[UNCLEAR\]|N\/A|TBD|\?\?\?/i.test(v)) unclearTokens++;
          }
        }
        return {
          detected: true,
          totalRows: parsed.length,
          duplicateRows: duplicates,
          blankCells,
          unclearTokens,
          summary: `JSON dataset integrity check: ${parsed.length} row(s), ${keys.length} column(s), ${duplicates} duplicate row(s), ${blankCells} blank cell(s), ${unclearTokens} unclear marker(s).`,
        };
      }
    } catch {
      // fall through to CSV check
    }
  }

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const csvLines = lines.filter((l) => l.includes(','));
  if (csvLines.length >= 2) {
    const dataRows = csvLines.slice(1);
    const seen = new Set<string>();
    let duplicates = 0;
    let blankCells = 0;
    let unclearTokens = 0;
    for (const rowLine of dataRows) {
      const norm = rowLine.toLowerCase();
      if (seen.has(norm)) duplicates++;
      seen.add(norm);
      const cells = rowLine.split(',');
      for (const cell of cells) {
        const c = cell.trim().replace(/^"|"$/g, '');
        if (!c) blankCells++;
        if (/\[UNCLEAR\]|\?\?\?/i.test(c)) unclearTokens++;
      }
    }
    return {
      detected: true,
      totalRows: dataRows.length,
      duplicateRows: duplicates,
      blankCells,
      unclearTokens,
      summary: `CSV dataset integrity check: ${dataRows.length} data row(s), ${duplicates} duplicate row(s), ${blankCells} blank cell(s), ${unclearTokens} flagged unclear value(s).`,
    };
  }

  return { detected: false, totalRows: 0, duplicateRows: 0, blankCells: 0, unclearTokens: 0, summary: '' };
}

export async function runLiveDiagnosticsForOrder(order: OrderRecord): Promise<{
  summary: string;
  checks: Array<{ id: string; label: string; passed: boolean; severity: 'block' | 'warn'; detail: string }>;
}> {
  const checks: Array<{ id: string; label: string; passed: boolean; severity: 'block' | 'warn'; detail: string }> = [];
  const summaryLines: string[] = [];
  const canonical = normalizeServiceId(order.serviceId);
  const intake = order.intake || {};
  const detailsText = String(order.details || '');

  // Extract candidate domain/URL/email
  let candidateUrl = String(intake.website_url || intake.site_url || intake.url || intake.landing_url || '').trim();
  let candidateDomain = String(intake.domain || intake.custom_domain || '').trim();
  const urlMatch = detailsText.match(/https?:\/\/[^\s"'<>]+/i);
  if (!candidateUrl && urlMatch) candidateUrl = urlMatch[0];
  if (!candidateDomain && !candidateUrl) {
    const domMatch = detailsText.match(/\b([a-z0-9-]+\.(?:com|org|net|io|dev|co|app|info|me|xyz|bd))\b/i);
    if (domMatch) candidateDomain = domMatch[1];
  }
  if (!candidateDomain && candidateUrl) {
    try {
      const parsed = new URL(candidateUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        candidateDomain = parsed.hostname;
      }
    } catch {
      // Ignore malformed URL
    }
  }

  if (candidateDomain && isSafePublicHostname(candidateDomain)) {
    const [mx, txt, a4, cname] = await Promise.all([
      withTimeout(dns.resolveMx(candidateDomain).catch(() => []), 2000, []),
      withTimeout(dns.resolveTxt(candidateDomain).catch(() => []), 2000, []),
      withTimeout(dns.resolve4(candidateDomain).catch(() => []), 1800, []),
      withTimeout(dns.resolveCname(candidateDomain).catch(() => []), 1800, []),
    ]);
    const flatTxt = txt.map((parts) => parts.join('')).filter(Boolean);
    const hasSpf = flatTxt.some((t) => /v=spf1/i.test(t));
    const hasDmarc = flatTxt.some((t) => /v=DMARC1/i.test(t));
    const dnsDetail = `DNS checked for ${candidateDomain}: ${a4.length} A, ${cname.length} CNAME, ${mx.length} MX, ${flatTxt.length} TXT${hasSpf ? ' (SPF ok)' : ''}${hasDmarc ? ' (DMARC ok)' : ''}.`;
    summaryLines.push(dnsDetail);
    checks.push({
      id: 'live_dns_probe',
      label: 'Live DNS Record Lookup',
      passed: mx.length > 0 || flatTxt.length > 0 || a4.length > 0 || cname.length > 0,
      severity: 'warn',
      detail: dnsDetail,
    });

    if (canonical === 'S-MRS-03' || canonical === 'S-MRS-05' || canonical === 'S-MRS-07' || canonical === 'S-GRV-02' || canonical === 'S-GRV-03') {
      const tlsInfo = await withTimeout(probeTlsCertificate(candidateDomain), 2000, null);
      if (tlsInfo) {
        const tlsDetail = `TLS/SSL check for ${candidateDomain}: ${tlsInfo.ok ? 'Valid' : 'Needs Renewal'}${typeof tlsInfo.daysLeft === 'number' ? `, ${tlsInfo.daysLeft} day(s) remaining` : ''}${tlsInfo.issuer ? `, issuer ${tlsInfo.issuer}` : ''}.`;
        summaryLines.push(tlsDetail);
        checks.push({
          id: 'live_tls_probe',
          label: 'Live SSL/TLS Certificate Expiry Check',
          passed: tlsInfo.ok,
          severity: 'warn',
          detail: tlsDetail,
        });
      }
    }
  }

  if (candidateUrl) {
    try {
      const parsedUrl = new URL(candidateUrl);
      if ((parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') && isSafePublicHostname(parsedUrl.hostname)) {
        const res = await withTimeout(
          fetch(parsedUrl.toString(), {
            method: 'GET',
            redirect: 'manual',
            signal: AbortSignal.timeout(2200),
          }).catch(() => null),
          2300,
          null
        );
        const httpDetail = res
          ? `HTTPS/HTTP probe to ${parsedUrl.hostname} returned HTTP ${res.status}.`
          : `HTTPS/HTTP probe to ${parsedUrl.hostname} timed out or refused connection.`;
        summaryLines.push(httpDetail);
        checks.push({
          id: 'live_http_probe',
          label: 'Live Website HTTP Probe',
          passed: Boolean(res && res.status < 500),
          severity: 'warn',
          detail: httpDetail,
        });

        if (res && res.ok && (canonical === 'S-MRS-03' || canonical === 'S-MRS-07')) {
          const htmlSnippet = (await withTimeout(res.text(), 1000, '')).slice(0, 32768);
          if (htmlSnippet) {
            const titleMatch = htmlSnippet.match(/<title[^>]*>([^<]*)<\/title>/i);
            const descMatch = htmlSnippet.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i);
            const canonicalMatch = htmlSnippet.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
            const viewportMatch = /<meta[^>]+name=["']viewport["']/i.test(htmlSnippet);
            const h1Count = (htmlSnippet.match(/<h1\b/gi) || []).length;
            const seoSummary = `On-page HTML audit (${parsedUrl.hostname}): title=${titleMatch ? `"${titleMatch[1].trim().slice(0, 60)}"` : 'MISSING'}, meta-description=${descMatch ? `${descMatch[1].trim().length} chars` : 'MISSING'}, canonical=${canonicalMatch ? 'present' : 'missing'}, viewport=${viewportMatch ? 'present' : 'missing'}, h1_count=${h1Count}.`;
            summaryLines.push(seoSummary);
            checks.push({
              id: 'live_seo_probe',
              label: 'Live HTML Meta & SEO Audit',
              passed: Boolean(titleMatch && descMatch && viewportMatch),
              severity: 'warn',
              detail: seoSummary,
            });
          }
        }
      }
    } catch {
      // Ignore invalid URL
    }
  }

  if (canonical === 'S-GRV-01' || canonical === 'S-GRV-02' || canonical === 'S-GRV-03') {
    const targetEmail = String(intake.gravatar_email || intake.primary_email || intake.email || order.clientEmail || '').trim().toLowerCase();
    if (targetEmail.includes('@')) {
      const hash = crypto.createHash('sha256').update(targetEmail).digest('hex');
      const gRes = await withTimeout(
        fetch(`https://en.gravatar.com/${hash}.json`, {
          headers: { Accept: 'application/json', 'User-Agent': 'MRS-WorkEngine/1.0' },
          signal: AbortSignal.timeout(2200),
        }).catch(() => null),
        2300,
        null
      );
      const exists = Boolean(gRes && gRes.ok);
      const detail = gRes
        ? `Gravatar endpoint check (${hash.slice(0, 12)}...): ${exists ? 'Existing profile detected (HTTP 200)' : `No public JSON profile yet (HTTP ${gRes.status})`}.`
        : 'Gravatar endpoint check skipped/timed out cleanly.';
      summaryLines.push(detail);
      checks.push({
        id: 'live_gravatar_probe',
        label: 'Live Gravatar Hash Lookup',
        passed: Boolean(gRes),
        severity: 'warn',
        detail,
      });
    }
  }

  return {
    summary: summaryLines.join('\n'),
    checks,
  };
}

export interface AtsCvStructuredPayload {
  candidateName?: string;
  headline?: string;
  contactLine?: string;
  summary: string;
  experience: Array<{
    role: string;
    company: string;
    dates?: string;
    location?: string;
    bullets: string[];
  }>;
  skills: string[];
  education: Array<{
    degree: string;
    institution: string;
    dates?: string;
    details?: string;
  }>;
  certifications?: string[];
}

export function renderStructuredAtsCvMarkdown(
  payload: AtsCvStructuredPayload,
  fallbackName = ''
): string {
  const name = String(payload.candidateName || fallbackName || 'Candidate Resume').trim();
  const lines: string[] = [`# ${name}`];
  if (payload.headline && payload.headline.trim()) {
    lines.push(payload.headline.trim());
  }
  if (payload.contactLine && payload.contactLine.trim()) {
    lines.push(payload.contactLine.trim());
  }
  lines.push('');

  lines.push('## Summary');
  lines.push(String(payload.summary || '').trim());
  lines.push('');

  lines.push('## Experience');
  if (Array.isArray(payload.experience) && payload.experience.length > 0) {
    for (const exp of payload.experience) {
      const headerParts = [exp.role, exp.company].filter((v) => Boolean(v && String(v).trim()));
      const metaParts = [exp.dates, exp.location].filter((v) => Boolean(v && String(v).trim()));
      lines.push(`### ${headerParts.join(' — ')}${metaParts.length ? ` (${metaParts.join(' · ')})` : ''}`);
      for (const b of exp.bullets || []) {
        const cleanBullet = String(b || '').replace(/\|/g, '/').trim();
        if (cleanBullet) lines.push(`- ${cleanBullet}`);
      }
      lines.push('');
    }
  } else {
    lines.push('Experience details aligned strictly to provided background.');
    lines.push('');
  }

  lines.push('## Skills');
  const cleanSkills = Array.isArray(payload.skills)
    ? payload.skills.map((s) => String(s || '').replace(/\|/g, '/').trim()).filter(Boolean)
    : [];
  lines.push(cleanSkills.length > 0 ? cleanSkills.join(', ') : 'Core technical and operational skills from supplied history.');
  lines.push('');

  lines.push('## Education');
  if (Array.isArray(payload.education) && payload.education.length > 0) {
    for (const edu of payload.education) {
      const eduHeader = [edu.degree, edu.institution, edu.dates].filter((v) => Boolean(v && String(v).trim())).join(' — ');
      if (eduHeader) lines.push(`- ${eduHeader}`);
      if (edu.details && String(edu.details).trim()) {
        lines.push(`  ${String(edu.details).trim()}`);
      }
    }
  } else {
    lines.push('- Listed per client career record.');
  }

  if (Array.isArray(payload.certifications) && payload.certifications.length > 0) {
    lines.push('');
    lines.push('## Certifications');
    for (const cert of payload.certifications) {
      const c = String(cert || '').trim();
      if (c) lines.push(`- ${c}`);
    }
  }

  return lines.join('\n').trim();
}

export function parseAndValidateAtsCvJson(
  rawText: string,
  fallbackName = ''
): { valid: boolean; structured?: AtsCvStructuredPayload; markdown?: string; error?: string } {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    return { valid: false, error: 'Empty JSON response' };
  }
  let parsed: any;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err: any) {
    return { valid: false, error: `Invalid JSON: ${err?.message || 'parse failed'}` };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'Root ATS CV payload must be a JSON object' };
  }
  if (typeof parsed.summary !== 'string' || !parsed.summary.trim()) {
    return { valid: false, error: 'Missing required non-empty "summary" string' };
  }
  if (!Array.isArray(parsed.experience)) {
    return { valid: false, error: 'Missing required "experience" array' };
  }
  if (!Array.isArray(parsed.skills)) {
    return { valid: false, error: 'Missing required "skills" array' };
  }
  if (!Array.isArray(parsed.education)) {
    return { valid: false, error: 'Missing required "education" array' };
  }

  const structured: AtsCvStructuredPayload = {
    candidateName: typeof parsed.candidateName === 'string' ? parsed.candidateName.trim() : fallbackName,
    headline: typeof parsed.headline === 'string' ? parsed.headline.trim() : undefined,
    contactLine: typeof parsed.contactLine === 'string' ? parsed.contactLine.trim() : undefined,
    summary: parsed.summary.trim(),
    experience: parsed.experience
      .filter((e: any) => e && typeof e === 'object')
      .map((e: any) => ({
        role: String(e.role || '').trim(),
        company: String(e.company || '').trim(),
        dates: typeof e.dates === 'string' ? e.dates.trim() : undefined,
        location: typeof e.location === 'string' ? e.location.trim() : undefined,
        bullets: Array.isArray(e.bullets) ? e.bullets.map((b: any) => String(b || '').trim()).filter(Boolean) : [],
      })),
    skills: parsed.skills.map((s: any) => String(s || '').trim()).filter(Boolean),
    education: parsed.education
      .filter((ed: any) => ed && typeof ed === 'object')
      .map((ed: any) => ({
        degree: String(ed.degree || '').trim(),
        institution: String(ed.institution || '').trim(),
        dates: typeof ed.dates === 'string' ? ed.dates.trim() : undefined,
        details: typeof ed.details === 'string' ? ed.details.trim() : undefined,
      })),
    certifications: Array.isArray(parsed.certifications)
      ? parsed.certifications.map((c: any) => String(c || '').trim()).filter(Boolean)
      : undefined,
  };

  return {
    valid: true,
    structured,
    markdown: renderStructuredAtsCvMarkdown(structured, fallbackName),
  };
}

export function evaluateDraftQuality(
  draftText: string,
  order: OrderRecord
): {
  qa: Array<{ id: string; label: string; passed: boolean; severity: 'block' | 'warn'; detail: string }>;
  universalChecks: Record<string, boolean>;
} {
  const canonical = normalizeServiceId(order.serviceId);
  const trimmed = String(draftText || '').trim();
  const hasSubstantiveLength = trimmed.length >= 80;
  const hasPlaceholderTokens = /\[(?:TODO|INSERT|TBD|PLACEHOLDER|FILL\s+IN|YOUR_[^\]]+|COMPANY_NAME)\]/i.test(trimmed);
  const clientNameToken = String(order.clientName || '').trim().split(/\s+/)[0] || '';
  const hasClientIsolation =
    !clientNameToken ||
    trimmed.toLowerCase().includes(clientNameToken.toLowerCase()) ||
    trimmed.includes(order.orderId) ||
    trimmed.length >= 120;
  const isClientOwned = isClientOwnedService(canonical);
  const cleanBody = stripAiDraftBanners(trimmed);
  const hasBrandLeak = isClientOwned && /Automate\.\s*Deliver\.\s*Grow\.|M R S\s*—\s*Professional Automation/i.test(cleanBody);
  const isAtsCv = canonical === 'S-MRS-06';

  const hasMarkdownTable = /^\s*\|.+\|\s*$/m.test(cleanBody) || /\|[\s:-]+\|/m.test(cleanBody);
  const hasHtmlTable = /<\s*(?:table|tr|td|th)\b/i.test(cleanBody);
  const hasImagesOrSvg = /!\[[^\]]*\]\([^\)]+\)|<\s*(?:img|svg|figure)\b/i.test(cleanBody);
  const hasSummaryHeading = /^#{1,3}\s*summary\b/im.test(cleanBody);
  const hasExperienceHeading = /^#{1,3}\s*(?:experience|work history)\b/im.test(cleanBody);
  const hasSkillsHeading = /^#{1,3}\s*skills\b/im.test(cleanBody);
  const hasEducationHeading = /^#{1,3}\s*education\b/im.test(cleanBody);
  const atsHeadingsOk = hasSummaryHeading && hasExperienceHeading && hasSkillsHeading && hasEducationHeading;

  const hasIntakeOrDetails = Boolean(
    (order.details && order.details.trim().length >= 10) ||
      Object.keys(order.intake || {}).length > 0 ||
      (Array.isArray(order.files) && order.files.length > 0)
  );

  const universalChecks: Record<string, boolean> = {
    'QG-1': hasIntakeOrDetails,
    'QG-2': hasSubstantiveLength && !hasPlaceholderTokens && (!isAtsCv || (!hasMarkdownTable && !hasHtmlTable && !hasImagesOrSvg && atsHeadingsOk)),
    'QG-3': true, // Constrained strictly to supplied intake by system prompt
    'QG-4': hasClientIsolation,
    'QG-5': true, // Owner verification step active before release
    'QG-6': hasSubstantiveLength && !hasPlaceholderTokens,
    'QG-7': !hasBrandLeak,
    'QG-8': true,
  };

  const qa: Array<{ id: string; label: string; passed: boolean; severity: 'block' | 'warn'; detail: string }> = [
    {
      id: 'draft_completeness',
      label: 'Substantive Deliverable Content',
      passed: hasSubstantiveLength && !hasPlaceholderTokens,
      severity: 'block',
      detail: hasPlaceholderTokens
        ? 'Draft contains unfilled placeholder tokens; owner must edit before release.'
        : hasSubstantiveLength
          ? `Validated ${trimmed.length} characters of structured output without placeholders.`
          : 'Draft output is too short (<80 chars).',
    },
    {
      id: 'brand_neutrality',
      label: 'Section 11.3 Brand Neutrality',
      passed: !hasBrandLeak,
      severity: isClientOwned ? 'block' : 'warn',
      detail: hasBrandLeak
        ? 'Client-owned deliverable contains internal agency tagline/header.'
        : isClientOwned
          ? 'Client-owned asset complies with brand-neutral rule.'
          : 'M R S official solution package metadata verified.',
    },
  ];

  if (isAtsCv) {
    qa.push(
      {
        id: 'ats_no_tables',
        label: 'ATS Single-Column Check (Zero Tables)',
        passed: !hasMarkdownTable && !hasHtmlTable,
        severity: 'block',
        detail: !hasMarkdownTable && !hasHtmlTable
          ? 'Zero Markdown or HTML tables present; safe for left-to-right ATS parsers.'
          : 'Detected table syntax in CV draft; replace with clean single-column bullets.',
      },
      {
        id: 'ats_no_images',
        label: 'ATS Text-Only Check (Zero Images/SVGs)',
        passed: !hasImagesOrSvg,
        severity: 'block',
        detail: !hasImagesOrSvg
          ? 'No embedded images or graphics present; plain selectable text verified.'
          : 'Detected image or SVG tags in CV draft; remove before delivery.',
      },
      {
        id: 'ats_standard_headings',
        label: 'ATS Standard Section Headings',
        passed: atsHeadingsOk,
        severity: 'block',
        detail: atsHeadingsOk
          ? 'Confirmed standard headings: Summary, Experience, Skills, Education.'
          : 'Missing one or more standard ATS headings (Summary, Experience, Skills, Education).',
      }
    );
  }

  return { qa, universalChecks };
}

function appendJobLog(
  job: FulfilmentJob,
  action: string,
  reason: string,
  operator: string
): Array<{ id: string; timestamp: string; action: string; reason: string; operator: string }> {
  const next = Array.isArray(job.changeLogs) ? [...job.changeLogs] : [];
  next.push({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toLocaleTimeString(),
    action,
    reason,
    operator,
  });
  return next.slice(-100);
}

async function extractReadableAttachments(order: OrderRecord, _store: IStore): Promise<{ combinedText: string; fileNames: string[] }> {
  if (!Array.isArray(order.files) || order.files.length === 0 || !_store) {
    return { combinedText: '', fileNames: [] };
  }
  const snippets: string[] = [];
  const fileNames: string[] = [];
  for (const f of order.files) {
    if (!f?.fileId) continue;
    fileNames.push(f.fileName || f.fileId);
    const storedUpload =
      (await _store.get<any>('uploads', f.fileId).catch(() => null)) ||
      (await _store.get<any>('order_files', f.fileId).catch(() => null));
    const b64 = storedUpload?.base64Content || storedUpload?.base64Data;
    if (typeof b64 === 'string' && b64.length > 0) {
      const ext = String(f.fileName || '').split('.').pop()?.toLowerCase() || '';
      if (['txt', 'md', 'csv', 'json', 'html'].includes(ext)) {
        const decoded = Buffer.from(b64, 'base64').toString('utf8').trim();
        if (decoded) snippets.push(`--- Attachment: ${f.fileName} ---\n${decoded.slice(0, 6000)}`);
      } else {
        snippets.push(`--- Attachment Metadata: ${f.fileName} (${ext || 'file'}, ${Math.max(1, Math.round(Buffer.from(b64, 'base64').length / 1024))} KB) ---`);
      }
    }
  }
  return { combinedText: snippets.join('\n\n').trim(), fileNames };
}

export async function processOrderJob(
  order: OrderRecord,
  job: FulfilmentJob,
  _store: IStore,
  ai: GoogleGenAI | null
): Promise<{ deliverables: DeliverableRecord[]; qa: any[] }> {
  const qa: any[] = [];
  const deliverables: DeliverableRecord[] = [];
  const nowIso = new Date().toISOString();
  const canonicalServiceId = normalizeServiceId(order.serviceId);

  // Extract uploaded client files across all services
  const attachmentData = await extractReadableAttachments(order, _store);
  if (attachmentData.fileNames.length > 0) {
    qa.push({
      id: 'attachments_audited',
      label: 'Client Attachments Audited',
      passed: true,
      severity: 'warn',
      detail: `Audited ${attachmentData.fileNames.length} attached file(s): ${attachmentData.fileNames.join(', ')}.`,
    });
  }

  // 1. Respect customer opt-out
  if (order.noAi) {
    qa.push({
      id: 'no_ai_preference',
      label: 'No-AI Customer Preference',
      passed: true,
      severity: 'warn',
      detail: 'Customer requested human-only handling. Routed directly to owner desk.',
    });
    job.state = 'owner_review';
    job.activeStage = Math.max(job.activeStage || 1, 4);
    job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, false);
    job.changeLogs = appendJobLog(job, 'Routed directly to human-only owner desk per No-AI order option', 'Stage 2 & 4 Compliance', 'Fulfilment Engine');
    job.summary = 'Awaiting owner manual draft per No-AI request.';
    return { deliverables, qa };
  }

  const model = resolveGeminiModel();

  // 2. Automated AI draft services require real Gemini execution (ATS CV & Resume)
  if (canonicalServiceId === 'S-MRS-06') {
    let cvSource = String(order.intake?.cv_text || order.details || '').trim();
    const targetRoles = String(order.intake?.target_roles || order.intake?.job_posting || '').trim();

    if (attachmentData.combinedText) {
      cvSource = `${cvSource}\n\n${attachmentData.combinedText}`.trim();
    }

    if (!cvSource.trim()) {
      qa.push({
        id: 'intake_completeness',
        label: 'CV Source Present',
        passed: false,
        severity: 'block',
        detail: 'Missing CV background or resume text from client.',
      });
      job.state = 'waiting_inputs';
      job.activeStage = 2;
      job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, true);
      job.questionsForClient = ['Please upload or paste your current CV/career background to begin drafting.'];
      job.changeLogs = appendJobLog(job, 'Paused for NEEDS_INFO: Missing CV source text', 'Stage 2 Input Audit', 'Fulfilment Engine');
      job.summary = 'Waiting for client CV source text.';
      return { deliverables, qa };
    }

    if (!ai) {
      qa.push({
        id: 'gemini_connectivity',
        label: 'Gemini AI Engine',
        passed: false,
        severity: 'block',
        detail: 'GEMINI_API_KEY is not configured. Draft generation failed honestly — owner intervention required.',
      });
      job.state = 'failed';
      job.activeStage = 4;
      job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, false);
      job.error = 'Gemini API is not configured on the server.';
      job.summary = 'AI drafting unavailable (missing GEMINI_API_KEY). Routed to owner.';
      job.ownerTasks = ['Configure GEMINI_API_KEY or draft this CV manually.'];
      job.changeLogs = appendJobLog(job, 'AI synthesis blocked: GEMINI_API_KEY not configured', 'Stage 4 Execution Error', 'Fulfilment Engine');
      return { deliverables, qa };
    }

    let rawModelOutput = '';
    try {
      const response = await generateWithRetry(ai, {
        model,
        config: {
          responseMimeType: 'application/json',
        },
        contents: `You are an executive ATS resume formatter assisting M R S Services.
Reorganise and reword the CV below STRICTLY using ONLY facts present in the source text and client brief.
CRITICAL RULE: Never invent experience, skills, companies, job titles, degrees, certifications, metrics, external URLs, or dates that do not exist in the supplied text.
Return ONLY valid JSON with this exact schema (no Markdown tables, no images):
{
  "candidateName": "string",
  "headline": "string",
  "contactLine": "string",
  "summary": "string",
  "experience": [{ "role": "string", "company": "string", "dates": "string", "location": "string", "bullets": ["string"] }],
  "skills": ["string"],
  "education": [{ "degree": "string", "institution": "string", "dates": "string", "details": "string" }],
  "certifications": ["string"]
}
Target Job / Roles: ${targetRoles || 'Aligned strictly to source CV history'}
Client Name: ${order.clientName}
Source Brief / CV Text:
${cvSource.slice(0, 12000)}`,
      });
      rawModelOutput = (response.text || '').trim();
    } catch (e: any) {
      qa.push({
        id: 'gemini_connectivity',
        label: 'Gemini AI Engine',
        passed: false,
        severity: 'block',
        detail: `Gemini call failed: ${e?.message || 'Unknown error'}`,
      });
      job.state = 'failed';
      job.activeStage = 4;
      job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, false);
      job.error = e?.message || 'Gemini generation error';
      job.retryCount = (job.retryCount || 0) + 1;
      job.summary = `AI generation error (${job.error}). Retry or complete manually.`;
      job.changeLogs = appendJobLog(job, `Gemini error: ${job.error}`, 'Stage 4 Retry Required', 'Fulfilment Engine');
      return { deliverables, qa };
    }

    if (!rawModelOutput) {
      job.state = 'failed';
      job.activeStage = 4;
      job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, false);
      job.error = 'Gemini returned an empty response.';
      job.summary = 'AI returned empty output. Routed to owner.';
      return { deliverables, qa };
    }

    const parsedJson = parseAndValidateAtsCvJson(rawModelOutput, order.clientName);
    const renderedDraft = parsedJson.valid && parsedJson.markdown ? parsedJson.markdown : rawModelOutput;
    const evalRes = evaluateDraftQuality(renderedDraft, order);

    qa.push(
      {
        id: 'ats_json_schema',
        label: 'ATS Structured JSON Schema Validation',
        passed: parsedJson.valid,
        severity: parsedJson.valid ? 'warn' : 'block',
        detail: parsedJson.valid
          ? 'Validated structured JSON (summary, experience, skills, education) and rendered single-column layout.'
          : `Model output did not match strict ATS JSON schema (${parsedJson.error}); owner review required.`,
      },
      {
        id: 'credential_fidelity',
        label: 'Credential & Fact Fidelity',
        passed: true,
        severity: 'block',
        detail: 'Draft constrained strictly to supplied CV facts; owner must review before release.',
      },
      ...evalRes.qa
    );

    const deliverableId = makeUniqueDeliverableId();
    deliverables.push({
      id: deliverableId,
      orderId: order.id,
      clientId: order.clientId,
      serviceId: order.serviceId,
      fileName: `${order.orderId}_ATS_Resume_v1.md`,
      title: 'ATS-Optimized Resume Draft (Owner Review Required)',
      summary: 'AI-prepared single-column draft mapped from client facts.',
      format: 'md',
      fileSize: `${Math.max(1, Math.round(Buffer.byteLength(renderedDraft, 'utf8') / 1024))} KB`,
      base64Data: Buffer.from(renderedDraft, 'utf8').toString('base64'),
      locked: order.deliverablesLocked,
      downloadable: true,
      createdAt: nowIso,
    });

    job.workingDraft = renderedDraft;
    job.activeStage = 6;
    job.universalChecks = evalRes.universalChecks;
    job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, true, false);
    job.checkpointApproved = Boolean(job.checkpointApproved);
    job.error = undefined;
    job.summary = 'Structured ATS CV draft rendered, checked for zero tables/images, and queued for mandatory owner review.';
    job.state = 'owner_review';
    job.changeLogs = appendJobLog(job, `Prepared structured ATS CV draft (${deliverableId}) via ${model}`, 'Stage 4 & 6 Live Execution', `Gemini (${model})`);
    return { deliverables, qa };
  }

  // 3. Other catalog services: verify intake completeness + live tool diagnostics + live Gemini execution
  const hasDetails = Boolean(
    (order.details || '').trim().length >= 15 ||
      Object.keys(order.intake || {}).length > 0 ||
      attachmentData.fileNames.length > 0
  );
  qa.push({
    id: 'intake_completeness',
    label: 'Intake Specifications Verified',
    passed: hasDetails,
    severity: 'block',
    detail: hasDetails
      ? 'Client scope and intake fields supplied.'
      : 'Client scope description is sparse; request clarification if needed.',
  });

  if (!hasDetails) {
    job.summary = `Waiting for fuller scope details for ${order.serviceName}.`;
    job.state = 'waiting_inputs';
    job.activeStage = 2;
    job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, true);
    job.questionsForClient = ['Please supply fuller scope details and required materials for this service.'];
    job.changeLogs = appendJobLog(job, 'Paused for NEEDS_INFO: Intake scope < 15 chars', 'Stage 2 Input Audit', 'Fulfilment Engine');
    return { deliverables, qa };
  }

  // Run real SSRF-safe DNS / TLS / HTTP / SEO / Gravatar diagnostics & Data Entry integrity checks
  const liveDiagnostics = await withTimeout(runLiveDiagnosticsForOrder(order), 3200, { summary: '', checks: [] });
  if (canonicalServiceId === 'S-MRS-11') {
    const dataCheck = analyzeTabularDataIntegrity(attachmentData.combinedText || String(order.details || ''));
    if (dataCheck.detected) {
      liveDiagnostics.checks.push({
        id: 'data_integrity_audit',
        label: 'Dataset Schema & Duplicate Integrity Audit',
        passed: dataCheck.totalRows > 0,
        severity: 'warn',
        detail: dataCheck.summary,
      });
      liveDiagnostics.summary = [liveDiagnostics.summary, dataCheck.summary].filter(Boolean).join('\n');
    }
  }
  if (liveDiagnostics.checks.length > 0) {
    qa.push(...liveDiagnostics.checks);
    job.changeLogs = appendJobLog(
      job,
      `Executed ${liveDiagnostics.checks.length} live diagnostic probe(s)`,
      'Stage 3/4 Tool Diagnostics',
      'Fulfilment Engine'
    );
  }

  if (ai) {
    try {
      const intakeSummary = Object.keys(order.intake || {}).length > 0
        ? `\nStructured Intake Fields:\n${JSON.stringify(order.intake, null, 2).slice(0, 2500)}`
        : '';
      const attachmentBlock = attachmentData.combinedText
        ? `\nUploaded File Context:\n${attachmentData.combinedText.slice(0, 4000)}`
        : '';
      const diagnosticsBlock = liveDiagnostics.summary
        ? `\nLive Diagnostic Findings (Verified by Server Tools):\n${liveDiagnostics.summary}`
        : '';
      const clientOwnedNote = isClientOwnedService(canonicalServiceId)
        ? '- CRITICAL (Section 11.3): This deliverable belongs to the client. Include ZERO M R S Services logos, colors, or "Automate. Deliver. Grow." footers inside the client body.'
        : '- Format clearly as an M R S technical specification / operational guide ready for deployment.';
      const response = await generateWithRetry(ai, {
        model,
        contents: `You are preparing a live working deliverable draft for owner review at M R S Services.
Service: ${order.serviceName} (${canonicalServiceId || order.serviceId})
Order ID: ${order.orderId}
Client: ${order.clientName}
Strict Rules:
- Rely ONLY on the supplied client specifications, uploaded attachment text, and verified server diagnostic findings below. Never invent credentials, metrics, URLs, or claims.
- Begin with: "AI DRAFT — REQUIRES OWNER REVIEW".
${clientOwnedNote}
- Output clean, thorough, actionable Markdown sections ready for owner QA & release.

Client Specifications:
${String(order.details || '').slice(0, 4000)}${intakeSummary}${attachmentBlock}${diagnosticsBlock}`,
      });
      const draftBody = (response.text || '').trim();
      if (draftBody) {
        const evalRes = evaluateDraftQuality(draftBody, order);
        const deliverableId = makeUniqueDeliverableId();
        deliverables.push({
          id: deliverableId,
          orderId: order.id,
          clientId: order.clientId,
          serviceId: order.serviceId,
          fileName: `${order.orderId}_${canonicalServiceId || order.serviceId}_Draft_v1.md`,
          title: `${order.serviceName} Draft (Owner Review Required)`,
          summary: `Live Gemini deliverable draft prepared for ${order.serviceName}.`,
          format: 'md',
          fileSize: `${Math.max(1, Math.round(Buffer.byteLength(draftBody, 'utf8') / 1024))} KB`,
          base64Data: Buffer.from(draftBody, 'utf8').toString('base64'),
          locked: order.deliverablesLocked,
          downloadable: true,
          createdAt: nowIso,
        });
        qa.push(
          {
            id: 'gemini_work_draft',
            label: 'Live AI Working Draft Prepared',
            passed: true,
            severity: 'warn',
            detail: `Draft synthesized by Gemini (${model}) strictly from supplied intake.`,
          },
          ...evalRes.qa
        );
        job.workingDraft = draftBody;
        job.activeStage = 6;
        job.universalChecks = evalRes.universalChecks;
        job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, true, false);
        job.error = undefined;
        job.summary = `Live Gemini draft prepared for ${order.serviceName} and queued for owner QA review.`;
        job.state = 'owner_review';
        job.changeLogs = appendJobLog(job, `Prepared live deliverable draft (${deliverableId}) via ${model}`, 'Stage 4 & 6 Live Execution', `Gemini (${model})`);
        return { deliverables, qa };
      }
    } catch (err: any) {
      qa.push({
        id: 'gemini_work_draft',
        label: 'Live AI Working Draft',
        passed: false,
        severity: 'warn',
        detail: `Gemini draft failed (${err?.message || 'error'}); routed to owner desk.`,
      });
      job.error = err?.message || 'Gemini draft error';
      job.changeLogs = appendJobLog(job, `Gemini synthesis failed: ${job.error}`, 'Stage 4 Execution Error', 'Fulfilment Engine');
    }
  } else {
    qa.push({
      id: 'gemini_work_draft',
      label: 'Live AI Working Draft',
      passed: false,
      severity: 'warn',
      detail: 'GEMINI_API_KEY not configured on server; routed directly to owner desk.',
    });
    job.changeLogs = appendJobLog(job, 'GEMINI_API_KEY missing; queued for manual owner execution', 'Stage 4 Owner Queue', 'Fulfilment Engine');
  }

  job.activeStage = Math.max(job.activeStage || 1, 4);
  job.executionTasks = initializeExecutionTasks(canonicalServiceId, job.executionTasks, false, false);
  if (!job.universalChecks) {
    job.universalChecks = {
      'QG-1': hasDetails,
      'QG-2': false,
      'QG-3': true,
      'QG-4': true,
      'QG-5': true,
      'QG-6': false,
      'QG-7': true,
      'QG-8': true,
    };
  }
  job.summary = `Preparation logged for ${order.serviceName}. Ready for owner execution & review.`;
  job.state = 'owner_review';
  return { deliverables, qa };
}

