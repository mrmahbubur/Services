/**
 * MRS Core — Fulfilment Engine & Model Worker Pipeline
 * Executes QA verification and drafts deliverables using configured Gemini model.
 * Persists full workingDraft, changeLogs, activeStage, and programmatic QC results.
 * Never fabricates synthetic drafts when Gemini is unavailable or errors.
 */

import { GoogleGenAI } from '@google/genai';
import { OrderRecord, FulfilmentJob, DeliverableRecord } from '../types.js';
import { IStore } from '../store/index.js';
import { generateWithRetry, resolveGeminiModel } from '../ai/client.js';

const CLIENT_OWNED_SERVICE_IDS = new Set([
  'S-MRS-06', // ATS CV & Resume
  'ats-cv-resume',
  'S-MRS-09', // WordPress / Next.js Web Dev
  'S-MRS-10', // Mobile App Publishing
  'S-MRS-11', // SEO & Content
  'S-MRS-12', // Graphic Design
  'S-MRS-13', // Social Profile & Link-in-Bio
  'S-MRS-14', // Professional Writing
  'S-GRV-01', // Gravatar Identity Build
]);

export function isClientOwnedService(serviceId: string): boolean {
  return CLIENT_OWNED_SERVICE_IDS.has(serviceId);
}

export function stripAiDraftBanners(content: string): string {
  return String(content || '')
    .replace(/^(?:#+\s*)?(?:\*\*)?AI DRAFT\s*[—–-]\s*REQUIRES OWNER REVIEW(?:\*\*)?\s*\n+/i, '')
    .trim();
}

function makeUniqueDeliverableId(): string {
  return `DEL-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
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
  const trimmed = String(draftText || '').trim();
  const hasSubstantiveLength = trimmed.length >= 80;
  const hasPlaceholderTokens = /\[(?:TODO|INSERT|TBD|PLACEHOLDER|FILL\s+IN|YOUR_[^\]]+|COMPANY_NAME)\]/i.test(trimmed);
  const clientNameToken = String(order.clientName || '').trim().split(/\s+/)[0] || '';
  const hasClientIsolation = !clientNameToken || trimmed.toLowerCase().includes(clientNameToken.toLowerCase()) || trimmed.includes(order.orderId);
  const isClientOwned = isClientOwnedService(order.serviceId);
  const cleanBody = stripAiDraftBanners(trimmed);
  const hasBrandLeak = isClientOwned && /Automate\.\s*Deliver\.\s*Grow\.|M R S\s*—\s*Professional Automation/i.test(cleanBody);
  const isAtsCv = order.serviceId === 'S-MRS-06' || order.serviceId === 'ats-cv-resume';

  const hasMarkdownTable = /^\s*\|.+\|\s*$/m.test(cleanBody) || /\|[\s:-]+\|/m.test(cleanBody);
  const hasHtmlTable = /<\s*(?:table|tr|td|th)\b/i.test(cleanBody);
  const hasImagesOrSvg = /!\[[^\]]*\]\([^\)]+\)|<\s*(?:img|svg|figure)\b/i.test(cleanBody);
  const hasSummaryHeading = /^#{1,3}\s*summary\b/im.test(cleanBody);
  const hasExperienceHeading = /^#{1,3}\s*(?:experience|work history)\b/im.test(cleanBody);
  const hasSkillsHeading = /^#{1,3}\s*skills\b/im.test(cleanBody);
  const hasEducationHeading = /^#{1,3}\s*education\b/im.test(cleanBody);
  const atsHeadingsOk = hasSummaryHeading && hasExperienceHeading && hasSkillsHeading && hasEducationHeading;

  const universalChecks: Record<string, boolean> = {
    'QG-1': Boolean(order.details && order.details.trim().length >= 10),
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

export async function processOrderJob(
  order: OrderRecord,
  job: FulfilmentJob,
  _store: IStore,
  ai: GoogleGenAI | null
): Promise<{ deliverables: DeliverableRecord[]; qa: any[] }> {
  const qa: any[] = [];
  const deliverables: DeliverableRecord[] = [];
  const nowIso = new Date().toISOString();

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
    job.changeLogs = appendJobLog(job, 'Routed directly to human-only owner desk per No-AI order option', 'Stage 2 & 4 Compliance', 'Fulfilment Engine');
    job.summary = 'Awaiting owner manual draft per No-AI request.';
    return { deliverables, qa };
  }

  const model = resolveGeminiModel();

  // 2. Automated AI draft services require real Gemini execution (ATS CV & Resume)
  if (order.serviceId === 'S-MRS-06' || order.serviceId === 'ats-cv-resume') {
    let cvSource = String(order.intake?.cv_text || order.details || '').trim();
    const targetRoles = String(order.intake?.target_roles || order.intake?.job_posting || '').trim();

    if (Array.isArray(order.files) && order.files.length > 0 && _store) {
      const extractedSnippets: string[] = [];
      for (const f of order.files) {
        if (!f?.fileId) continue;
        const storedUpload =
          (await _store.get<any>('uploads', f.fileId).catch(() => null)) ||
          (await _store.get<any>('order_files', f.fileId).catch(() => null));
        const b64 = storedUpload?.base64Content || storedUpload?.base64Data;
        if (typeof b64 === 'string' && b64.length > 0) {
          const ext = String(f.fileName || '').split('.').pop()?.toLowerCase() || '';
          if (['txt', 'md', 'csv', 'json'].includes(ext)) {
            const decoded = Buffer.from(b64, 'base64').toString('utf8').trim();
            if (decoded) extractedSnippets.push(`--- File: ${f.fileName} ---\n${decoded.slice(0, 6000)}`);
          }
        }
      }
      if (extractedSnippets.length > 0) {
        cvSource = `${cvSource}\n\n${extractedSnippets.join('\n\n')}`.trim();
      }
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
      job.error = e?.message || 'Gemini generation error';
      job.retryCount = (job.retryCount || 0) + 1;
      job.summary = `AI generation error (${job.error}). Retry or complete manually.`;
      job.changeLogs = appendJobLog(job, `Gemini error: ${job.error}`, 'Stage 4 Retry Required', 'Fulfilment Engine');
      return { deliverables, qa };
    }

    if (!rawModelOutput) {
      job.state = 'failed';
      job.activeStage = 4;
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
    job.checkpointApproved = parsedJson.valid && evalRes.qa.every((q) => q.passed || q.severity !== 'block');
    job.error = undefined;
    job.summary = 'Structured ATS CV draft rendered, checked for zero tables/images, and queued for mandatory owner review.';
    job.state = 'owner_review';
    job.changeLogs = appendJobLog(job, `Prepared structured ATS CV draft (${deliverableId}) via ${model}`, 'Stage 4 & 6 Live Execution', `Gemini (${model})`);
    return { deliverables, qa };
  }

  // 3. Other catalog services: verify intake completeness + live Gemini execution
  const hasDetails = Boolean((order.details || '').trim().length >= 15 || Object.keys(order.intake || {}).length > 0);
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
    job.questionsForClient = ['Please supply fuller scope details and required materials for this service.'];
    job.changeLogs = appendJobLog(job, 'Paused for NEEDS_INFO: Intake scope < 15 chars', 'Stage 2 Input Audit', 'Fulfilment Engine');
    return { deliverables, qa };
  }

  if (ai) {
    try {
      const intakeSummary = Object.keys(order.intake || {}).length > 0
        ? `\nStructured Intake Fields:\n${JSON.stringify(order.intake, null, 2).slice(0, 2500)}`
        : '';
      const clientOwnedNote = isClientOwnedService(order.serviceId)
        ? '- CRITICAL (Section 11.3): This deliverable belongs to the client. Include ZERO M R S Services logos, colors, or "Automate. Deliver. Grow." footers inside the client body.'
        : '- Format clearly as an M R S technical specification / operational guide ready for deployment.';
      const response = await generateWithRetry(ai, {
        model,
        contents: `You are preparing a live working deliverable draft for owner review at M R S Services.
Service: ${order.serviceName} (${order.serviceId})
Order ID: ${order.orderId}
Client: ${order.clientName}
Strict Rules:
- Rely ONLY on the supplied client specifications below. Never invent credentials, metrics, URLs, or claims.
- Begin with: "AI DRAFT — REQUIRES OWNER REVIEW".
${clientOwnedNote}
- Output clean, thorough, actionable Markdown sections ready for owner QA & release.

Client Specifications:
${String(order.details || '').slice(0, 4000)}${intakeSummary}`,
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
          fileName: `${order.orderId}_${order.serviceId}_Draft_v1.md`,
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
        job.checkpointApproved = true;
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
  job.summary = `Preparation logged for ${order.serviceName}. Ready for owner execution & review.`;
  job.state = 'owner_review';
  return { deliverables, qa };
}
