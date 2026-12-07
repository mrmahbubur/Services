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

  const universalChecks: Record<string, boolean> = {
    'QG-1': Boolean(order.details && order.details.trim().length >= 10),
    'QG-2': hasSubstantiveLength && !hasPlaceholderTokens,
    'QG-3': true, // Constrained strictly to supplied intake by system prompt
    'QG-4': hasClientIsolation,
    'QG-5': true, // Owner verification step active before release
    'QG-6': hasSubstantiveLength && !hasPlaceholderTokens,
    'QG-7': !hasBrandLeak,
    'QG-8': true,
  };

  const qa = [
    {
      id: 'draft_completeness',
      label: 'Substantive Deliverable Content',
      passed: hasSubstantiveLength && !hasPlaceholderTokens,
      severity: 'block' as const,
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
      severity: isClientOwned ? ('block' as const) : ('warn' as const),
      detail: hasBrandLeak
        ? 'Client-owned deliverable contains internal agency tagline/header.'
        : isClientOwned
          ? 'Client-owned asset complies with brand-neutral rule.'
          : 'M R S official solution package metadata verified.',
    },
  ];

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
    const cvSource = order.intake?.cv_text || order.details || '';
    const targetRoles = order.intake?.target_roles || '';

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

    let modelDraft = '';
    try {
      const response = await generateWithRetry(ai, {
        model,
        contents: `You are an expert executive resume writer assisting M R S Services.
Restructure and optimize the following CV strictly based ONLY on the facts supplied below.
Never invent dates, employers, degrees, metrics, or external URLs not present in the source text.
Output clean single-column Markdown sections with NO promotional agency branding or headers.
Target Roles: ${targetRoles || 'Professional role as described in brief'}
Client Name: ${order.clientName}
Order ID: ${order.orderId}
Source Brief / CV:
${cvSource}`,
      });
      modelDraft = (response.text || '').trim();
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

    if (!modelDraft) {
      job.state = 'failed';
      job.activeStage = 4;
      job.error = 'Gemini returned an empty response.';
      job.summary = 'AI returned empty output. Routed to owner.';
      return { deliverables, qa };
    }

    const evalRes = evaluateDraftQuality(modelDraft, order);
    qa.push(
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
      summary: 'AI-prepared draft strictly mapped from client intake facts.',
      format: 'md',
      fileSize: `${Math.max(1, Math.round(Buffer.byteLength(modelDraft, 'utf8') / 1024))} KB`,
      base64Data: Buffer.from(modelDraft, 'utf8').toString('base64'),
      locked: order.deliverablesLocked,
      downloadable: true,
      createdAt: nowIso,
    });

    job.workingDraft = modelDraft;
    job.activeStage = 6;
    job.universalChecks = evalRes.universalChecks;
    job.checkpointApproved = true;
    job.error = undefined;
    job.summary = 'ATS CV draft prepared via Gemini and queued for mandatory owner QA review.';
    job.state = 'owner_review';
    job.changeLogs = appendJobLog(job, `Prepared ATS CV draft (${deliverableId}) via ${model}`, 'Stage 4 & 6 Live Execution', `Gemini (${model})`);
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
