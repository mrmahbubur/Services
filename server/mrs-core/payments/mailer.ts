/**
 * MRS Core — Backend Transactional & Activation Email Dispatcher
 * Integrates the official Lettr SDK (`lettr`), Lettr SMTP / Nodemailer,
 * Resend API, and Gmail OAuth API with retry, backoff, and idempotency guards.
 * Never fabricates email delivery: logs honest outbox status when no transport secret is configured.
 */

import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import {
  Lettr,
  isIdempotencyInProgressError,
  isValidIdempotencyKey,
  type LettrError,
  type SendEmailRequest,
} from 'lettr';
import { IStore } from '../store/index.js';
import { getServerConfig, type ServerConfig } from '../config.js';

export type TransactionalEmailKind =
  | 'activation_code'
  | 'payment_verified'
  | 'order_receipt'
  | 'welcome_signup'
  | 'pin_reset'
  | 'deliverable_ready'
  | 'contact_inquiry'
  | 'notice';

export type EmailProvider = 'lettr' | 'lettr_smtp' | 'smtp' | 'resend' | 'gmail' | 'none';

export interface EmailDispatchParams {
  to: string;
  subject: string;
  text: string;
  html: string;
  orderId?: string;
  invoiceId?: string;
  paymentId?: string;
  kind: TransactionalEmailKind;
  codeMask?: string;
  monthsPaid?: number;
  tag?: string;
  idempotencyKey?: string;
  replyTo?: string;
  sandbox?: boolean;
}

export interface EmailDispatchResult {
  sent: boolean;
  provider: EmailProvider;
  status: 'sent' | 'pending_mailer_config' | 'failed';
  messageId?: string;
  fromAddress?: string;
  sandboxUsed?: boolean;
  detail: string;
  attempts?: number;
  sentAt: string;
}

export interface EmailTransportStatus {
  configured: boolean;
  activeProvider: EmailProvider;
  lettrSdkConfigured: boolean;
  lettrSmtpConfigured: boolean;
  smtpConfigured: boolean;
  resendConfigured: boolean;
  gmailConfigured: boolean;
  smtpHost: string | null;
  smtpPort: number | null;
  fromAddress: string;
  sendingDomain: string;
}

export interface LettrDnsRecordSpec {
  record: string;
  type: string;
  host: string;
  value: string;
}

export interface LettrDomainDiagnostics {
  domain: string;
  fromAddress: string;
  checkedAt: string;
  expectedRecords: LettrDnsRecordSpec[];
  dns: {
    cname: {
      host: string;
      expected: string;
      records: string[];
      ok: boolean;
    };
    dkim: {
      host: string;
      selector: string;
      expected: string;
      records: string[];
      ok: boolean;
    };
    dmarc: {
      host: string;
      expected: string;
      records: string[];
      ok: boolean;
    };
  };
  lettrApi: {
    checked: boolean;
    domainStatus: string | null;
    cnameStatus: string | null;
    dkimStatus: string | null;
    dmarcStatus: string | null;
    error: string | null;
  };
}

let cachedLettrKey = '';
let cachedLettrClient: Lettr | null = null;

function getLettrClient(apiKey: string): Lettr {
  if (cachedLettrClient && cachedLettrKey === apiKey) {
    return cachedLettrClient;
  }
  cachedLettrClient = new Lettr(apiKey, { userAgent: 'mrs-services/1.0.0' });
  cachedLettrKey = apiKey;
  return cachedLettrClient;
}

function escapeEmailHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseSenderAddress(rawFrom: string, fallbackEmail: string): { email: string; name?: string } {
  const trimmed = rawFrom.trim();
  const angleMatch = trimmed.match(/^(.+?)\s*<([^<>\s]+@[^<>\s]+)>$/);
  if (angleMatch) {
    const cleanName = angleMatch[1].replace(/^["']|["']$/g, '').trim();
    return {
      email: angleMatch[2].trim(),
      ...(cleanName ? { name: cleanName } : {}),
    };
  }
  if (trimmed.includes('@')) {
    return { email: trimmed };
  }
  return { email: fallbackEmail, name: 'M R S Services' };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableLettrError(error: LettrError): boolean {
  if (error.type === 'network') return true;
  if (error.type === 'api') {
    if (isIdempotencyInProgressError(error)) return true;
    if (typeof error.retry_after === 'number' && error.retry_after > 0) return true;
    return error.error_code === 'send_error' || error.error_code === 'transmission_failed';
  }
  return false;
}

function formatLettrError(error: LettrError): string {
  if (error.type === 'validation') {
    const fields = Object.entries(error.errors || {})
      .map(([k, msgs]) => `${k}: ${Array.isArray(msgs) ? msgs.join(', ') : String(msgs)}`)
      .join('; ');
    return fields ? `${error.message} (${fields})` : error.message;
  }
  if (error.type === 'api') {
    return `${error.error_code}: ${error.message}`;
  }
  return error.message;
}

function getLettrErrorCode(error: LettrError): string | undefined {
  if (error.type === 'api') return error.error_code;
  if (error.type === 'validation') return error.error_code;
  return undefined;
}

async function sendViaLettrSdkWithRetry(
  apiKey: string,
  request: SendEmailRequest,
  idempotencyKey?: string,
  maxRetries = 2
): Promise<
  | { ok: true; requestId: string; attempts: number }
  | { ok: false; detail: string; errorCode?: string; attempts: number }
> {
  const client = getLettrClient(apiKey);
  const validKey =
    idempotencyKey && isValidIdempotencyKey(idempotencyKey) ? idempotencyKey : undefined;

  let attempts = 0;
  let lastDetail = 'Unknown Lettr error';
  let lastErrorCode: string | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts = attempt + 1;
    try {
      const { data, error } = await client.emails.send(
        request,
        validKey ? { idempotencyKey: validKey } : undefined
      );
      if (!error && data?.request_id) {
        return { ok: true, requestId: data.request_id, attempts };
      }
      if (error) {
        lastDetail = formatLettrError(error);
        lastErrorCode = getLettrErrorCode(error);
        if (!isRetryableLettrError(error) || attempt === maxRetries) {
          return { ok: false, detail: lastDetail, errorCode: lastErrorCode, attempts };
        }
        const delayMs =
          error.type === 'api' && typeof error.retry_after === 'number'
            ? Math.min(5000, Math.max(200, error.retry_after * 1000))
            : Math.min(3000, 350 * Math.pow(2, attempt));
        await sleep(delayMs);
      }
    } catch (err: any) {
      lastDetail = err?.message || 'Unexpected Lettr SDK failure';
      if (attempt === maxRetries) {
        return { ok: false, detail: lastDetail, errorCode: lastErrorCode, attempts };
      }
      await sleep(350 * Math.pow(2, attempt));
    }
  }

  return { ok: false, detail: lastDetail, errorCode: lastErrorCode, attempts };
}

function isRetryableSmtpError(err: any): boolean {
  const code = String(err?.code || '').toUpperCase();
  const responseCode = Number(err?.responseCode || 0);
  if (
    code === 'ECONNRESET' ||
    code === 'ETIMEDOUT' ||
    code === 'ESOCKET' ||
    code === 'ECONNREFUSED' ||
    code === 'EPIPE' ||
    code === 'EAI_AGAIN'
  ) {
    return true;
  }
  return responseCode >= 400 && responseCode < 500;
}

async function sendViaSmtpWithRetry(
  smtpOpts: {
    host: string;
    port: number;
    secure: boolean;
    requireTls?: boolean;
    user: string;
    pass: string;
  },
  mail: {
    from: string;
    to: string;
    replyTo: string;
    subject: string;
    text: string;
    html: string;
  },
  maxRetries = 2
): Promise<{ ok: true; messageId: string; attempts: number } | { ok: false; detail: string; attempts: number }> {
  const transporter = nodemailer.createTransport({
    host: smtpOpts.host,
    port: smtpOpts.port,
    secure: smtpOpts.secure,
    ...(smtpOpts.requireTls && !smtpOpts.secure ? { requireTLS: true } : {}),
    auth: {
      user: smtpOpts.user,
      pass: smtpOpts.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  let attempts = 0;
  let lastDetail = 'Unknown SMTP error';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts = attempt + 1;
    try {
      const info = await transporter.sendMail(mail);
      return { ok: true, messageId: info.messageId, attempts };
    } catch (err: any) {
      lastDetail = err?.message || 'SMTP send error';
      if (!isRetryableSmtpError(err) || attempt === maxRetries) {
        return { ok: false, detail: lastDetail, attempts };
      }
      await sleep(350 * Math.pow(2, attempt));
    }
  }

  return { ok: false, detail: lastDetail, attempts };
}

function resolveDefaultFromAddress(cfg: ServerConfig, activeProvider: EmailProvider): string {
  if (cfg.smtpFrom) return cfg.smtpFrom;
  if (cfg.emailFrom) return cfg.emailFrom;
  if (activeProvider === 'lettr' || activeProvider === 'lettr_smtp' || cfg.lettrApiKey || /lettr\.com$/i.test(cfg.smtpHost)) {
    const domain = cfg.lettrSandbox ? 'dev.uselettr.com' : cfg.lettrSendingDomain;
    return `M R S Services <noreply@${domain}>`;
  }
  return `M R S Services <${cfg.ownerEmail}>`;
}

export function getEmailTransportStatus(): EmailTransportStatus {
  const cfg = getServerConfig();
  const lettrSdkConfigured = Boolean(cfg.lettrApiKey);
  const smtpConfigured = Boolean(cfg.smtpHost && cfg.smtpUser && cfg.smtpPass);
  const lettrSmtpConfigured = Boolean(smtpConfigured && /lettr\.com$/i.test(cfg.smtpHost));
  const resendConfigured = Boolean(cfg.resendApiKey);
  const gmailConfigured = Boolean(cfg.gmailOAuthToken || cfg.gmailRefreshToken);

  let activeProvider: EmailProvider = 'none';
  if (lettrSdkConfigured && cfg.emailTransport !== 'smtp') {
    activeProvider = 'lettr';
  } else if (lettrSmtpConfigured) {
    activeProvider = 'lettr_smtp';
  } else if (smtpConfigured) {
    activeProvider = 'smtp';
  } else if (resendConfigured) {
    activeProvider = 'resend';
  } else if (cfg.gmailOAuthToken) {
    activeProvider = 'gmail';
  }

  const fromAddress = resolveDefaultFromAddress(cfg, activeProvider);
  const senderEmail = parseSenderAddress(fromAddress, cfg.ownerEmail).email;
  const senderDomain = senderEmail.includes('@') ? senderEmail.split('@')[1].toLowerCase() : cfg.lettrSendingDomain;

  return {
    configured: activeProvider !== 'none' || gmailConfigured,
    activeProvider,
    lettrSdkConfigured,
    lettrSmtpConfigured,
    smtpConfigured,
    resendConfigured,
    gmailConfigured,
    smtpHost: cfg.smtpHost || null,
    smtpPort: cfg.smtpHost ? cfg.smtpPort : null,
    fromAddress,
    sendingDomain: senderDomain || cfg.lettrSendingDomain,
  };
}

let cachedDomainDnsSpec: { domain: string; records: LettrDnsRecordSpec[] } | null = null;

function loadLettrDomainDnsSpec(): { domain: string; records: LettrDnsRecordSpec[] } {
  if (cachedDomainDnsSpec) return cachedDomainDnsSpec;
  const fallback: { domain: string; records: LettrDnsRecordSpec[] } = {
    domain: 'mail.mrs-services.ai.studio',
    records: [
      {
        record: 'Return-Path',
        type: 'CNAME',
        host: 'mail.mrs-services.ai.studio',
        value: 'sparkpostmail.com',
      },
      {
        record: 'DKIM',
        type: 'TXT',
        host: 'scph1226._domainkey.mail.mrs-services.ai.studio',
        value: 'v=DKIM1;k=rsa;h=sha256;',
      },
      {
        record: 'DMARC',
        type: 'TXT',
        host: '_dmarc.mail.mrs-services.ai.studio',
        value: 'v=DMARC1;p=none;',
      },
    ],
  };
  try {
    const jsonPath = path.join(
      process.cwd(),
      'public',
      'assets',
      'aistudio',
      'mail.mrs-services.ai.studio-dns-records_536f5fd4.json'
    );
    if (fs.existsSync(jsonPath)) {
      const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (parsed && typeof parsed.domain === 'string' && Array.isArray(parsed.records)) {
        cachedDomainDnsSpec = {
          domain: parsed.domain.trim().toLowerCase(),
          records: parsed.records.filter(
            (r: any) =>
              r &&
              typeof r.record === 'string' &&
              typeof r.type === 'string' &&
              typeof r.host === 'string' &&
              typeof r.value === 'string'
          ),
        };
        return cachedDomainDnsSpec;
      }
    }
  } catch {
    // Use fallback when file unavailable
  }
  cachedDomainDnsSpec = fallback;
  return cachedDomainDnsSpec;
}

export async function verifyLettrDomainSetup(domainOverride?: string): Promise<LettrDomainDiagnostics> {
  const cfg = getServerConfig();
  const status = getEmailTransportStatus();
  const spec = loadLettrDomainDnsSpec();
  const rawDomain = (domainOverride || cfg.lettrSendingDomain || status.sendingDomain || spec.domain || 'mail.mrs-services.ai.studio')
    .trim()
    .toLowerCase();
  const domain = /^[a-z0-9.-]+\.[a-z]{2,}$/.test(rawDomain) ? rawDomain : spec.domain;

  const cnameSpec = spec.records.find((r) => r.type === 'CNAME');
  const dkimSpec = spec.records.find((r) => r.record.toUpperCase() === 'DKIM');
  const dmarcSpec = spec.records.find((r) => r.record.toUpperCase() === 'DMARC');

  const selector = dkimSpec?.host.split('._domainkey.')[0] || 'scph1226';
  const dkimHost = `${selector}._domainkey.${domain}`;
  const dmarcHost = `_dmarc.${domain}`;
  const expectedCname = cnameSpec?.value || 'sparkpostmail.com';
  const expectedDkim = dkimSpec?.value || 'v=DKIM1;k=rsa;h=sha256;';
  const expectedDmarc = dmarcSpec?.value || 'v=DMARC1;p=none;';

  const resolveSafeCname = async (host: string): Promise<string[]> => {
    try {
      return await dns.promises.resolveCname(host);
    } catch {
      return [];
    }
  };
  const resolveSafeTxt = async (host: string): Promise<string[]> => {
    try {
      const chunks = await dns.promises.resolveTxt(host);
      return chunks.map((parts) => parts.join(''));
    } catch {
      return [];
    }
  };

  const [cnameRecords, dkimRecords, dmarcRecords] = await Promise.all([
    resolveSafeCname(domain),
    resolveSafeTxt(dkimHost),
    resolveSafeTxt(dmarcHost),
  ]);

  const cnameOk = cnameRecords.some((r) =>
    r.replace(/\.$/, '').toLowerCase() === expectedCname.replace(/\.$/, '').toLowerCase()
  );
  const dkimOk = dkimRecords.some((r) => {
    const clean = r.replace(/\s+/g, '');
    return expectedDkim.length > 40 ? clean.includes(expectedDkim.replace(/\s+/g, '')) : clean.includes('v=DKIM1');
  });
  const dmarcOk = dmarcRecords.some((r) => r.includes('v=DMARC1'));

  let domainStatus: string | null = null;
  let cnameStatus: string | null = null;
  let dkimStatus: string | null = null;
  let dmarcStatus: string | null = null;
  let lettrErr: string | null = null;
  let checked = false;

  if (cfg.lettrApiKey) {
    checked = true;
    try {
      const client = getLettrClient(cfg.lettrApiKey);
      const verifyRes = await client.domains.verify(domain);
      if (verifyRes.error) {
        lettrErr = formatLettrError(verifyRes.error);
      } else if (verifyRes.data) {
        cnameStatus = verifyRes.data.cname_status || null;
        dkimStatus = verifyRes.data.dkim_status || null;
        dmarcStatus = verifyRes.data.dmarc_status || null;
        domainStatus =
          verifyRes.data.dkim_status === 'valid' && verifyRes.data.cname_status === 'valid'
            ? 'approved'
            : 'pending';
      }
    } catch (err: any) {
      lettrErr = err?.message || 'Unable to query Lettr domain verification API';
    }
  }

  return {
    domain,
    fromAddress: status.fromAddress,
    checkedAt: new Date().toISOString(),
    expectedRecords: spec.records,
    dns: {
      cname: {
        host: domain,
        expected: expectedCname,
        records: cnameRecords,
        ok: cnameOk,
      },
      dkim: {
        host: dkimHost,
        selector,
        expected: expectedDkim,
        records: dkimRecords,
        ok: dkimOk,
      },
      dmarc: {
        host: dmarcHost,
        expected: expectedDmarc,
        records: dmarcRecords,
        ok: dmarcOk,
      },
    },
    lettrApi: {
      checked,
      domainStatus,
      cnameStatus,
      dkimStatus,
      dmarcStatus,
      error: lettrErr,
    },
  };
}

export function formatDhakaDateTime(iso: string | Date = new Date()): string {
  try {
    const dt = typeof iso === 'string' ? new Date(iso) : iso;
    return `${new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dt)} (Asia/Dhaka)`;
  } catch {
    return new Date().toISOString();
  }
}

async function recordOutbox(
  store: IStore,
  outboxId: string,
  cleanTo: string,
  params: EmailDispatchParams,
  res: EmailDispatchResult
) {
  await store.set('email_outbox', outboxId, {
    id: outboxId,
    to: cleanTo || 'missing',
    subject: params.subject,
    kind: params.kind,
    orderId: params.orderId,
    invoiceId: params.invoiceId,
    paymentId: params.paymentId,
    codeMask: params.codeMask,
    monthsPaid: params.monthsPaid,
    ...res,
  });
}

export async function dispatchBackendEmail(
  store: IStore,
  params: EmailDispatchParams
): Promise<EmailDispatchResult> {
  const cfg = getServerConfig();
  const status = getEmailTransportStatus();
  const cleanTo = String(params.to || '').trim();
  const nowIso = new Date().toISOString();
  const ownerEmail = cfg.ownerEmail;
  const fromAddress = status.fromAddress;
  const replyTo = (params.replyTo || ownerEmail).trim();

  const outboxId = `EML-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (!cleanTo || !cleanTo.includes('@')) {
    const res: EmailDispatchResult = {
      sent: false,
      provider: 'none',
      status: 'failed',
      detail: 'Valid verified recipient email is missing.',
      sentAt: nowIso,
    };
    await recordOutbox(store, outboxId, cleanTo, params, res);
    return res;
  }

  // 1. Official Lettr SDK (Primary when LETTR_API_KEY is configured and EMAIL_TRANSPORT !== 'smtp')
  if (cfg.lettrApiKey && cfg.emailTransport !== 'smtp') {
    const sender = params.sandbox
      ? { email: 'noreply@dev.uselettr.com', name: 'M R S Services' }
      : parseSenderAddress(fromAddress, ownerEmail);
    const idempKey = params.idempotencyKey || outboxId;
    const buildLettrRequest = (fromEmail: string, fromName?: string): SendEmailRequest => ({
      from: fromEmail,
      ...(fromName ? { from_name: fromName } : {}),
      to: [cleanTo],
      reply_to: replyTo,
      subject: params.subject,
      html: params.html,
      text: params.text,
      tag: params.tag || params.kind,
      options: { transactional: true },
    });

    let usedFromEmail = sender.email;
    let sandboxUsed = Boolean(params.sandbox || cfg.lettrSandbox || /@dev\.uselettr\.com$/i.test(sender.email));
    let sendRes = await sendViaLettrSdkWithRetry(
      cfg.lettrApiKey,
      buildLettrRequest(sender.email, sender.name),
      idempKey
    );

    // Automatic Lettr Sandbox fallback: if sending domain isn't verified/live yet, retry once via dev.uselettr.com
    if (
      sendRes.ok === false &&
      (sendRes.errorCode === 'unconfigured_domain' || sendRes.errorCode === 'invalid_domain') &&
      !/@dev\.uselettr\.com$/i.test(sender.email)
    ) {
      const sbFrom = 'noreply@dev.uselettr.com';
      const sbIdempKey = `${idempKey}_sb`.slice(0, 255);
      const sbRes = await sendViaLettrSdkWithRetry(
        cfg.lettrApiKey,
        buildLettrRequest(sbFrom, sender.name || 'M R S Services'),
        sbIdempKey
      );
      if (sbRes.ok === true) {
        usedFromEmail = sbFrom;
        sandboxUsed = true;
        sendRes = {
          ok: true,
          requestId: sbRes.requestId,
          attempts: sendRes.attempts + sbRes.attempts,
        };
      }
    }

    if (sendRes.ok === true) {
      const result: EmailDispatchResult = {
        sent: true,
        provider: 'lettr',
        status: 'sent',
        messageId: sendRes.requestId,
        fromAddress: usedFromEmail,
        sandboxUsed,
        detail: sandboxUsed
          ? `Delivered via Lettr SDK (sandbox ${usedFromEmail}) targeting ${cleanTo}`
          : `Delivered via Lettr SDK to ${cleanTo}`,
        attempts: sendRes.attempts,
        sentAt: nowIso,
      };
      await recordOutbox(store, outboxId, cleanTo, params, result);
      return result;
    }

    const failRes: EmailDispatchResult = {
      sent: false,
      provider: 'lettr',
      status: 'failed',
      fromAddress: usedFromEmail,
      detail: `Lettr SDK dispatch failed after ${sendRes.attempts} attempt(s): ${sendRes.detail}`,
      attempts: sendRes.attempts,
      sentAt: nowIso,
    };
    await recordOutbox(store, outboxId, cleanTo, params, failRes);
    return failRes;
  }

  // 2. Lettr SMTP / Standard SMTP via Nodemailer (smtp.lettr.com:465 TLS or 587/2587 STARTTLS)
  if (cfg.smtpHost && cfg.smtpUser && cfg.smtpPass) {
    const isLettrSmtp = /lettr\.com$/i.test(cfg.smtpHost);
    const provider: EmailProvider = isLettrSmtp ? 'lettr_smtp' : 'smtp';
    const smtpRes = await sendViaSmtpWithRetry(
      {
        host: cfg.smtpHost,
        port: cfg.smtpPort,
        secure: cfg.smtpSecure,
        requireTls: cfg.smtpRequireTls,
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
      {
        from: fromAddress,
        to: cleanTo,
        replyTo,
        subject: params.subject,
        text: params.text,
        html: params.html,
      }
    );

    if (smtpRes.ok === true) {
      const result: EmailDispatchResult = {
        sent: true,
        provider,
        status: 'sent',
        messageId: smtpRes.messageId,
        detail: `Delivered via ${isLettrSmtp ? 'Lettr SMTP' : 'SMTP'} (${cfg.smtpHost}:${cfg.smtpPort}) to ${cleanTo}`,
        attempts: smtpRes.attempts,
        sentAt: nowIso,
      };
      await recordOutbox(store, outboxId, cleanTo, params, result);
      return result;
    }

    const failRes: EmailDispatchResult = {
      sent: false,
      provider,
      status: 'failed',
      detail: `${isLettrSmtp ? 'Lettr SMTP' : 'SMTP'} dispatch failed after ${smtpRes.attempts} attempt(s): ${smtpRes.detail}`,
      attempts: smtpRes.attempts,
      sentAt: nowIso,
    };
    await recordOutbox(store, outboxId, cleanTo, params, failRes);
    return failRes;
  }

  // 3. Resend REST API (Fallback)
  if (cfg.resendApiKey) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [cleanTo],
          reply_to: replyTo,
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      const data: any = await r.json().catch(() => ({}));
      if (r.ok && data.id) {
        const result: EmailDispatchResult = {
          sent: true,
          provider: 'resend',
          status: 'sent',
          messageId: data.id,
          detail: `Delivered via Resend API to ${cleanTo}`,
          sentAt: nowIso,
        };
        await recordOutbox(store, outboxId, cleanTo, params, result);
        return result;
      }
      throw new Error(data.message || `Resend HTTP ${r.status}`);
    } catch (err: any) {
      const failRes: EmailDispatchResult = {
        sent: false,
        provider: 'resend',
        status: 'failed',
        detail: `Resend dispatch failed: ${err?.message || 'Unknown error'}`,
        sentAt: nowIso,
      };
      await recordOutbox(store, outboxId, cleanTo, params, failRes);
      return failRes;
    }
  }

  // 4. Gmail REST API OAuth Access Token (Fallback)
  const gmailToken = cfg.gmailOAuthToken;
  if (gmailToken) {
    try {
      const rawMime = [
        `From: ${fromAddress}`,
        `To: ${cleanTo}`,
        `Reply-To: ${replyTo}`,
        `Subject: ${params.subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        '',
        params.text,
      ].join('\r\n');
      const encoded = Buffer.from(rawMime, 'utf8').toString('base64url');
      const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${gmailToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw: encoded }),
      });
      const data: any = await r.json().catch(() => ({}));
      if (r.ok && data.id) {
        const result: EmailDispatchResult = {
          sent: true,
          provider: 'gmail',
          status: 'sent',
          messageId: data.id,
          detail: `Delivered via Gmail API to ${cleanTo}`,
          sentAt: nowIso,
        };
        await recordOutbox(store, outboxId, cleanTo, params, result);
        return result;
      }
      throw new Error(data?.error?.message || `Gmail API HTTP ${r.status}`);
    } catch (err: any) {
      const failRes: EmailDispatchResult = {
        sent: false,
        provider: 'gmail',
        status: 'failed',
        detail: `Gmail API dispatch failed: ${err?.message || 'Unknown error'}`,
        sentAt: nowIso,
      };
      await recordOutbox(store, outboxId, cleanTo, params, failRes);
      return failRes;
    }
  }

  // No server email transport secret configured — record transparently without fabricating delivery
  const pendingRes: EmailDispatchResult = {
    sent: false,
    provider: 'none',
    status: 'pending_mailer_config',
    detail:
      'Email queued cleanly, but outbound delivery requires LETTR_API_KEY (or SMTP_HOST=smtp.lettr.com with SMTP_USERNAME=lettr and SMTP_PASSWORD) in server Secrets. Logged in Admin Email Outbox.',
    sentAt: nowIso,
  };
  await recordOutbox(store, outboxId, cleanTo, params, pendingRes);
  return pendingRes;
}

export async function sendActivationOrVerificationEmail(
  store: IStore,
  opts: {
    clientEmail: string;
    clientName: string;
    orderId: string;
    invoiceId: string;
    serviceName: string;
    paymentId: string;
    transactionId: string;
    methodId: string;
    amount: number;
    currency: 'USD' | 'BDT';
    activationCode?: string;
    codeMask?: string;
    monthsPaid?: number;
    expiresAt?: string;
  }
): Promise<EmailDispatchResult> {
  const verifiedTime = formatDhakaDateTime(new Date());
  const expiresTime = opts.expiresAt ? formatDhakaDateTime(opts.expiresAt) : '';

  const hasActivationCode = Boolean(opts.activationCode && opts.monthsPaid);
  const subject = hasActivationCode
    ? `[M R S] Payment Verified & ${opts.monthsPaid}-Month Activation Code — ${opts.orderId}`
    : `[M R S] Payment Verified — Invoice ${opts.invoiceId} (${opts.orderId})`;

  const text = hasActivationCode
    ? [
        `Hello ${opts.clientName || 'Client'},`,
        '',
        `Your payment for ${opts.serviceName} (${opts.orderId}) has been verified automatically by M R S backend inspection.`,
        '',
        `Invoice ID      : ${opts.invoiceId}`,
        `Payment Method  : ${opts.methodId}`,
        `Transaction ID  : ${opts.transactionId}`,
        `Amount Verified : ${opts.amount} ${opts.currency}`,
        `Verified At     : ${verifiedTime}`,
        `Plan Duration   : ${opts.monthsPaid} Month(s)`,
        `Valid Until     : ${expiresTime}`,
        '',
        `YOUR ${opts.monthsPaid}-MONTH ACTIVATION CODE (SHOWN ONCE):`,
        `${opts.activationCode}`,
        '',
        `Security Notice: Only this ${opts.monthsPaid}-month activation code is issued for the paid duration. Save it securely; only a cryptographic SHA-256 hash is retained on our servers.`,
        '',
        'You can monitor your order status and invoices anytime inside your Client Portal using your Client ID & 6-digit PIN.',
        '',
        '— Camellia, M R S AI assistant',
      ].join('\n')
    : [
        `Hello ${opts.clientName || 'Client'},`,
        '',
        `Your payment for ${opts.serviceName} (${opts.orderId}) has been verified automatically by M R S backend inspection.`,
        '',
        `Invoice ID      : ${opts.invoiceId}`,
        `Payment Method  : ${opts.methodId}`,
        `Transaction ID  : ${opts.transactionId}`,
        `Amount Verified : ${opts.amount} ${opts.currency}`,
        `Verified At     : ${verifiedTime}`,
        '',
        'Your deliverables will unlock automatically in your Client Portal once completed and checked.',
        '',
        '— Camellia, M R S AI assistant',
      ].join('\n');

  const safeClientName = escapeEmailHtml(opts.clientName || 'Client');
  const safeServiceName = escapeEmailHtml(opts.serviceName);
  const safeOrderId = escapeEmailHtml(opts.orderId);
  const safeInvoiceId = escapeEmailHtml(opts.invoiceId);
  const safeMethodId = escapeEmailHtml(opts.methodId);
  const safeTrxId = escapeEmailHtml(opts.transactionId);
  const safeActivationCode = escapeEmailHtml(opts.activationCode);

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #22D3EE; font-size: 18px;">M R S — Payment Verified</h2>
      <p style="margin: 0 0 16px; color: #8FA3C0; font-size: 14px;">Hello ${safeClientName}, your remittance for <strong>${safeServiceName}</strong> (${safeOrderId}) has been verified.</p>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Invoice:</strong> ${safeInvoiceId}</div>
        <div><strong>Method:</strong> ${safeMethodId}</div>
        <div><strong>Transaction ID:</strong> <code style="color: #34D399;">${safeTrxId}</code></div>
        <div><strong>Verified Amount:</strong> ${opts.amount} ${escapeEmailHtml(opts.currency)}</div>
        <div><strong>Verified Time:</strong> ${escapeEmailHtml(verifiedTime)}</div>
      </div>
      ${
        hasActivationCode
          ? `<div style="margin-top: 16px; background: #16233B; border: 1px solid #22D3EE; border-radius: 12px; padding: 16px; text-align: center;">
              <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #22D3EE; font-weight: 700;">${opts.monthsPaid}-Month Activation Code (Shown Once)</div>
              <div style="margin: 8px 0; font-family: 'JetBrains Mono', monospace; font-size: 20px; font-weight: 700; color: #FFFFFF; letter-spacing: 0.06em;">${safeActivationCode}</div>
              <div style="font-size: 12px; color: #8FA3C0;">Valid until: ${escapeEmailHtml(expiresTime)}</div>
            </div>`
          : ''
      }
      <p style="margin-top: 18px; font-size: 12px; color: #8FA3C0;">— Camellia, M R S AI assistant</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: opts.clientEmail,
    subject,
    text,
    html,
    orderId: opts.orderId,
    invoiceId: opts.invoiceId,
    paymentId: opts.paymentId,
    kind: hasActivationCode ? 'activation_code' : 'payment_verified',
    codeMask: opts.codeMask,
    monthsPaid: opts.monthsPaid,
    idempotencyKey: `pay_${opts.paymentId}`,
  });
}

export async function sendOrderConfirmationEmail(
  store: IStore,
  opts: {
    clientEmail: string;
    clientName: string;
    clientId: string;
    orderId: string;
    invoiceId: string;
    paymentReferenceCode: string;
    serviceName: string;
    amountUSD: number;
    amountBDT: number;
    isNewClient: boolean;
  }
): Promise<EmailDispatchResult> {
  const issuedAt = formatDhakaDateTime(new Date());
  const subject = `[M R S] Order Receipt & Invoice ${opts.invoiceId} — ${opts.orderId}`;

  const text = [
    `Hello ${opts.clientName || 'Client'},`,
    '',
    `Your order for ${opts.serviceName} has been registered.`,
    '',
    `Order ID          : ${opts.orderId}`,
    `Invoice ID        : ${opts.invoiceId}`,
    `Payment Reference : ${opts.paymentReferenceCode}`,
    `Client ID         : ${opts.clientId}`,
    `Amount            : $${opts.amountUSD} USD (${opts.amountBDT} BDT)`,
    `Created At        : ${issuedAt}`,
    opts.isNewClient
      ? 'Portal Access     : Your one-time 6-digit PIN was shown on screen at signup. Keep it safely for Client Portal login.'
      : 'Portal Access     : Sign in to your Client Portal anytime with your Client ID & 6-digit PIN.',
    '',
    '— Camellia, M R S AI assistant',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #22D3EE; font-size: 18px;">M R S — Order &amp; Invoice Receipt</h2>
      <p style="margin: 0 0 16px; color: #8FA3C0; font-size: 14px;">Hello ${escapeEmailHtml(opts.clientName || 'Client')}, thank you for placing an order for <strong>${escapeEmailHtml(opts.serviceName)}</strong>.</p>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Order ID:</strong> ${escapeEmailHtml(opts.orderId)}</div>
        <div><strong>Invoice ID:</strong> ${escapeEmailHtml(opts.invoiceId)}</div>
        <div><strong>Payment Reference:</strong> <code style="color: #22D3EE;">${escapeEmailHtml(opts.paymentReferenceCode)}</code></div>
        <div><strong>Client ID:</strong> ${escapeEmailHtml(opts.clientId)}</div>
        <div><strong>Total:</strong> $${opts.amountUSD} USD (${opts.amountBDT} BDT)</div>
        <div><strong>Created:</strong> ${escapeEmailHtml(issuedAt)}</div>
      </div>
      <p style="margin-top: 16px; font-size: 12px; color: #8FA3C0;">${
        opts.isNewClient
          ? 'Your one-time 6-digit Client Portal PIN was shown once at checkout. Save it safely to track progress and unlock deliverables.'
          : 'Track live work state, invoices, and deliverables anytime in your Client Portal.'
      }</p>
      <p style="margin-top: 12px; font-size: 12px; color: #8FA3C0;">— Camellia, M R S AI assistant</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: opts.clientEmail,
    subject,
    text,
    html,
    orderId: opts.orderId,
    invoiceId: opts.invoiceId,
    kind: 'order_receipt',
    idempotencyKey: `ord_${opts.orderId}`,
  });
}

export async function sendClientSignupEmail(
  store: IStore,
  opts: {
    clientEmail: string;
    clientName: string;
    clientId: string;
  }
): Promise<EmailDispatchResult> {
  const createdAt = formatDhakaDateTime(new Date());
  const subject = `[M R S] Welcome to Client Portal — ${opts.clientId}`;

  const text = [
    `Hello ${opts.clientName || 'Client'},`,
    '',
    'Your private M R S Client Portal workspace is ready.',
    '',
    `Client ID : ${opts.clientId}`,
    `Email     : ${opts.clientEmail}`,
    `Created   : ${createdAt}`,
    '',
    'Use your Client ID and your 6-digit PIN (displayed at registration) to sign in, upload briefs, verify payments, and download deliverables.',
    '',
    '— Camellia, M R S AI assistant',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #22D3EE; font-size: 18px;">Welcome to M R S Client Portal</h2>
      <p style="margin: 0 0 16px; color: #8FA3C0; font-size: 14px;">Hello ${escapeEmailHtml(opts.clientName || 'Client')}, your isolated client workspace has been created.</p>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Client ID:</strong> <code style="color: #34D399;">${escapeEmailHtml(opts.clientId)}</code></div>
        <div><strong>Email:</strong> ${escapeEmailHtml(opts.clientEmail)}</div>
        <div><strong>Registered:</strong> ${escapeEmailHtml(createdAt)}</div>
      </div>
      <p style="margin-top: 16px; font-size: 12px; color: #8FA3C0;">Sign in using your Client ID and the 6-digit PIN shown during registration.</p>
      <p style="margin-top: 12px; font-size: 12px; color: #8FA3C0;">— Camellia, M R S AI assistant</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: opts.clientEmail,
    subject,
    text,
    html,
    kind: 'welcome_signup',
    idempotencyKey: `signup_${opts.clientId}`,
  });
}

export async function sendPinResetNoticeEmail(
  store: IStore,
  opts: {
    clientEmail: string;
    clientName: string;
    clientId: string;
    initiatedBy: 'client' | 'owner';
  }
): Promise<EmailDispatchResult> {
  const updatedAt = formatDhakaDateTime(new Date());
  const subject = `[M R S] Security Notice: Client Portal PIN Updated (${opts.clientId})`;
  const actorNote =
    opts.initiatedBy === 'owner'
      ? 'An administrator reset your 6-digit Client Portal PIN. Request the new PIN directly from your owner contact if you did not request this reset.'
      : 'Your 6-digit Client Portal PIN was updated and all prior sessions were refreshed.';

  const text = [
    `Hello ${opts.clientName || 'Client'},`,
    '',
    actorNote,
    '',
    `Client ID  : ${opts.clientId}`,
    `Updated At : ${updatedAt}`,
    '',
    'If you did not recognize this change, reply to this email immediately.',
    '',
    '— Camellia, M R S AI assistant',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #F59E0B; font-size: 18px;">Client Portal PIN Security Notice</h2>
      <p style="margin: 0 0 16px; color: #8FA3C0; font-size: 14px;">Hello ${escapeEmailHtml(opts.clientName || 'Client')}, ${escapeEmailHtml(actorNote)}</p>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Client ID:</strong> ${escapeEmailHtml(opts.clientId)}</div>
        <div><strong>Timestamp:</strong> ${escapeEmailHtml(updatedAt)}</div>
      </div>
      <p style="margin-top: 16px; font-size: 12px; color: #8FA3C0;">If you did not request this update, reply immediately to alert M R S support.</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: opts.clientEmail,
    subject,
    text,
    html,
    kind: 'pin_reset',
    idempotencyKey: `pin_${opts.clientId}_${Date.now()}`,
  });
}

export async function sendDeliverableReadyEmail(
  store: IStore,
  opts: {
    clientEmail: string;
    clientName: string;
    orderId: string;
    serviceName: string;
    deliverableTitle: string;
    locked: boolean;
  }
): Promise<EmailDispatchResult> {
  const releasedAt = formatDhakaDateTime(new Date());
  const subject = `[M R S] Deliverable Published for ${opts.orderId} — ${opts.deliverableTitle}`;
  const unlockText = opts.locked
    ? 'A watermarked preview is available now in your Client Portal; full files unlock automatically once invoice settlement completes.'
    : 'Your final deliverable is unlocked and ready to preview or download in your Client Portal.';

  const text = [
    `Hello ${opts.clientName || 'Client'},`,
    '',
    `A new deliverable ("${opts.deliverableTitle}") for ${opts.serviceName} (${opts.orderId}) has been published.`,
    '',
    unlockText,
    `Published At : ${releasedAt}`,
    '',
    '— Camellia, M R S AI assistant',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #34D399; font-size: 18px;">Deliverable Published</h2>
      <p style="margin: 0 0 16px; color: #8FA3C0; font-size: 14px;">Hello ${escapeEmailHtml(opts.clientName || 'Client')}, <strong>${escapeEmailHtml(opts.deliverableTitle)}</strong> is now available for order <strong>${escapeEmailHtml(opts.orderId)}</strong> (${escapeEmailHtml(opts.serviceName)}).</p>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Status:</strong> ${opts.locked ? 'Preview Ready (Payment Required for Download)' : 'Unlocked & Ready'}</div>
        <div><strong>Published:</strong> ${escapeEmailHtml(releasedAt)}</div>
      </div>
      <p style="margin-top: 16px; font-size: 12px; color: #8FA3C0;">${escapeEmailHtml(unlockText)}</p>
      <p style="margin-top: 12px; font-size: 12px; color: #8FA3C0;">— Camellia, M R S AI assistant</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: opts.clientEmail,
    subject,
    text,
    html,
    orderId: opts.orderId,
    kind: 'deliverable_ready',
    idempotencyKey: `deliv_${opts.orderId}_${Date.now()}`,
  });
}

export async function sendContactInquiryNoticeEmail(
  store: IStore,
  opts: {
    ownerEmail: string;
    senderName: string;
    senderEmail: string;
    inquiryId: string;
    message: string;
  }
): Promise<EmailDispatchResult> {
  const receivedAt = formatDhakaDateTime(new Date());
  const subject = `[M R S] New Contact Inquiry ${opts.inquiryId} from ${opts.senderName}`;
  const text = [
    `Inquiry ID : ${opts.inquiryId}`,
    `From       : ${opts.senderName} <${opts.senderEmail}>`,
    `Received   : ${receivedAt}`,
    '',
    opts.message,
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #22D3EE; font-size: 18px;">New Contact Inquiry (${escapeEmailHtml(opts.inquiryId)})</h2>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Sender:</strong> ${escapeEmailHtml(opts.senderName)} (${escapeEmailHtml(opts.senderEmail)})</div>
        <div><strong>Received:</strong> ${escapeEmailHtml(receivedAt)}</div>
        <div style="margin-top: 10px; white-space: pre-wrap;">${escapeEmailHtml(opts.message)}</div>
      </div>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: opts.ownerEmail,
    replyTo: opts.senderEmail,
    subject,
    text,
    html,
    kind: 'contact_inquiry',
    idempotencyKey: `inq_${opts.inquiryId}`,
  });
}

export async function sendAdminNoticeEmail(
  store: IStore,
  opts: {
    to: string;
    subject: string;
    body: string;
    replyTo?: string;
  }
): Promise<EmailDispatchResult> {
  const cleanTo = String(opts.to || '').trim();
  const cleanSubject = String(opts.subject || '').trim();
  const cleanBody = String(opts.body || '').trim();
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 12px; color: #22D3EE; font-size: 18px;">${escapeEmailHtml(cleanSubject)}</h2>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7; white-space: pre-wrap;">${escapeEmailHtml(cleanBody)}</div>
      <p style="margin-top: 16px; font-size: 12px; color: #8FA3C0;">— Camellia, M R S AI assistant</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: cleanTo,
    replyTo: opts.replyTo,
    subject: cleanSubject,
    text: cleanBody,
    html,
    kind: 'notice',
  });
}

export async function sendLettrTestEmail(
  store: IStore,
  opts: {
    to?: string;
    sandbox?: boolean;
  } = {}
): Promise<EmailDispatchResult> {
  const cfg = getServerConfig();
  const target = String(opts.to || cfg.ownerEmail).trim();
  const sentAt = formatDhakaDateTime(new Date());
  const useSandbox = Boolean(opts.sandbox ?? cfg.lettrSandbox);

  const subject = '[M R S] Lettr Transactional Email Test';
  const text = [
    'M R S Services — Lettr Integration Test',
    '',
    `Dispatched At : ${sentAt}`,
    `Intended To   : ${target}`,
    `Sandbox Mode  : ${useSandbox ? 'Enabled (from dev.uselettr.com -> Lettr account inbox)' : 'Auto (verified domain with sandbox fallback)'}`,
    '',
    'Note: With a Lettr sandbox lttr_ key, emails send from dev.uselettr.com and deliver to your own Lettr inbox regardless of the To address.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0B1220; color: #E6EDF7; border: 1px solid #22314D; border-radius: 16px; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #22D3EE; font-size: 18px;">Lettr Transactional Test Email</h2>
      <p style="margin: 0 0 14px; color: #8FA3C0; font-size: 14px;">Your M R S backend successfully dispatched a test message via Lettr.</p>
      <div style="background: #111B2E; border: 1px solid #22314D; border-radius: 12px; padding: 14px; font-size: 13px; line-height: 1.7;">
        <div><strong>Target Recipient:</strong> ${escapeEmailHtml(target)}</div>
        <div><strong>Timestamp:</strong> ${escapeEmailHtml(sentAt)}</div>
        <div><strong>Mode:</strong> ${useSandbox ? 'Sandbox (dev.uselettr.com)' : 'Live / Auto-Sandbox'}</div>
      </div>
      <p style="margin-top: 14px; font-size: 12px; color: #8FA3C0;">When using a Lettr sandbox key, emails deliver only to your own Lettr inbox regardless of the recipient address.</p>
    </div>
  `;

  return dispatchBackendEmail(store, {
    to: target,
    subject,
    text,
    html,
    kind: 'notice',
    tag: 'lettr_test',
    sandbox: useSandbox,
  });
}
