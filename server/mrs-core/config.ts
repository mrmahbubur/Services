/**
 * MRS Core — Centralized Environment Configuration
 * Reads all environment variables and secrets in one server-side module.
 * Never import this module in client/browser code.
 */

export interface ServerConfig {
  nodeEnv: string;
  isProduction: boolean;
  isGcpRuntime: boolean;
  port: number;
  host: string;
  appUrl: string;
  renderExternalUrl: string;
  ownerEmail: string;
  dataDir: string;
  geminiApiKey: string;
  geminiModel: string;
  adminPassword: string;
  smsSigningKey: string;
  ingestSecret: string;
  cronSecret: string;
  smsBearerToken: string;
  firebaseServiceAccount: string;
  gravatarApiKey: string;
  gravatarProfileSlug: string;
  resendApiKey: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  emailFrom: string;
  gmailOAuthToken: string;
  gmailRefreshToken: string;
  supabaseUrl: string;
  supabaseKey: string;
  allowedOrigins: string[];
}

export function getServerConfig(): ServerConfig {
  const portArgIndex = process.argv.indexOf('--port');
  let port = 3000;
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const cliPort = Number(process.argv[portArgIndex + 1]);
    if (!Number.isNaN(cliPort) && cliPort > 0) port = cliPort;
  } else if (process.env.PORT) {
    const envPort = Number(process.env.PORT);
    if (!Number.isNaN(envPort) && envPort > 0) port = envPort;
  }

  const hostArgIndex = process.argv.indexOf('--host');
  const host =
    hostArgIndex !== -1 && process.argv[hostArgIndex + 1]
      ? process.argv[hostArgIndex + 1]
      : '0.0.0.0';

  const smtpPort = Number(process.env.SMTP_PORT || 587);

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    isProduction: process.env.NODE_ENV === 'production',
    isGcpRuntime: Boolean(
      process.env.K_SERVICE ||
        process.env.GOOGLE_CLOUD_PROJECT ||
        process.env.FUNCTION_TARGET ||
        process.env.CLOUD_RUN_JOB
    ),
    port,
    host,
    appUrl: (process.env.APP_URL || '').trim(),
    renderExternalUrl: (process.env.RENDER_EXTERNAL_URL || '').trim(),
    ownerEmail: (process.env.OWNER_EMAIL || 'mr216873@gmail.com').trim(),
    dataDir: (process.env.MRS_DATA_DIR || '').trim(),
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.MRS_GEMINI_MODEL || '').trim(),
    adminPassword: (process.env.MRS_ADMIN_PASSWORD || '').trim(),
    smsSigningKey: (process.env.MRS_SMS_SIGNING_KEY || '').trim(),
    ingestSecret: (process.env.MRS_INGEST_SECRET || '').trim(),
    cronSecret: (process.env.MRS_CRON_SECRET || '').trim(),
    smsBearerToken: (process.env.MRS_SMS_BEARER_TOKEN || '').trim(),
    firebaseServiceAccount: (process.env.FIREBASE_SERVICE_ACCOUNT || '').trim(),
    gravatarApiKey: (process.env.GRAVATAR_API_KEY || '').trim(),
    gravatarProfileSlug: (process.env.GRAVATAR_PROFILE_SLUG || 'mrxshahin').trim(),
    resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
    smtpHost: (process.env.SMTP_HOST || '').trim(),
    smtpPort: Number.isFinite(smtpPort) && smtpPort > 0 ? smtpPort : 587,
    smtpSecure: smtpPort === 465 || process.env.SMTP_SECURE === 'true',
    smtpUser: (process.env.SMTP_USER || '').trim(),
    smtpPass: (process.env.SMTP_PASS || '').trim(),
    smtpFrom: (process.env.SMTP_FROM || '').trim(),
    emailFrom: (process.env.EMAIL_FROM || '').trim(),
    gmailOAuthToken: (
      process.env.GMAIL_OAUTH_TOKEN ||
      process.env.GOOGLE_GMAIL_ACCESS_TOKEN ||
      ''
    ).trim(),
    gmailRefreshToken: (process.env.GOOGLE_GMAIL_REFRESH_TOKEN || '').trim(),
    supabaseUrl: (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim(),
    supabaseKey: (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim(),
    allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

const STRICT_HOST_RE = /^[a-z0-9.-]+(?::\d{1,5})?$/;
const DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4_OCTET_RE = /^(?:0|[1-9]\d{0,2})$/;

function isCanonicalIpv4(hostnameOnly: string): boolean {
  const parts = hostnameOnly.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!IPV4_OCTET_RE.test(p)) return false;
    const num = Number(p);
    return num >= 0 && num <= 255;
  });
}

function validateSingleHost(rawHost: string): string {
  if (/[\x00-\x1f\x7f\s\\@]/.test(rawHost)) return '';
  const value = rawHost.toLowerCase();
  if (!value || value.length > 255 || !STRICT_HOST_RE.test(value)) return '';

  const colonIdx = value.indexOf(':');
  const hostnameOnly = colonIdx === -1 ? value : value.slice(0, colonIdx);
  const portPart = colonIdx === -1 ? '' : value.slice(colonIdx + 1);

  if (!hostnameOnly || hostnameOnly.length > 253) return '';
  if (hostnameOnly.startsWith('.') || hostnameOnly.endsWith('.') || hostnameOnly.includes('..')) {
    return '';
  }

  const labels = hostnameOnly.split('.');
  if (labels.some((label) => !DNS_LABEL_RE.test(label))) {
    return '';
  }

  if (labels.every((l) => /^\d+$/.test(l))) {
    if (!isCanonicalIpv4(hostnameOnly)) return '';
  } else {
    const tld = labels[labels.length - 1];
    if (!/[a-z]/.test(tld)) return '';
  }

  if (portPart) {
    if (!/^[1-9]\d{0,4}$/.test(portPart)) return '';
    const portNum = Number(portPart);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) return '';
  }

  try {
    const parsed = new URL(`https://${value}`);
    if (parsed.username || parsed.password) return '';
    const parsedHostname = parsed.hostname.toLowerCase();
    const expected = parsed.port ? `${parsedHostname}:${parsed.port}` : parsedHostname;
    return expected === value ? value : '';
  } catch {
    return '';
  }
}

export function sanitizeOriginHeader(rawOrigin?: string | string[]): string {
  if (!rawOrigin || Array.isArray(rawOrigin)) return '';
  if (/[\x00-\x1f\x7f\\@]/.test(rawOrigin)) return '';
  const trimmed = rawOrigin.trim();
  if (!trimmed || /\s/.test(trimmed) || trimmed.toLowerCase() === 'null') return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (parsed.username || parsed.password) return '';
    if (parsed.pathname !== '/' || parsed.search || parsed.hash) return '';
    const canonicalOrigin = parsed.origin.toLowerCase();
    if (canonicalOrigin !== trimmed.toLowerCase()) return '';
    return validateSingleHost(parsed.host) ? canonicalOrigin : '';
  } catch {
    return '';
  }
}

export function sanitizeHostHeader(raw?: string | string[], allowCommaList = false): string {
  if (!raw) return '';
  if (Array.isArray(raw)) {
    if (!allowCommaList || raw.length === 0) return '';
    return sanitizeHostHeader(raw.join(','), true);
  }
  if (/[\x00-\x1f\x7f\\@]/.test(raw)) return '';
  if (!allowCommaList) {
    if (raw.includes(',')) return '';
    return validateSingleHost(raw.trim());
  }

  const segments = raw.split(',').map((part) => part.trim());
  if (segments.length === 0 || segments.some((part) => !part)) return '';
  const validated = segments.map((part) => validateSingleHost(part));
  if (validated.some((v) => !v)) return '';
  return validated[0];
}

function isLoopbackHost(hostWithPort: string): boolean {
  const hostname = hostWithPort.split(':')[0].toLowerCase();
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

function isInternalProxyHost(hostWithPort: string): boolean {
  const hostname = hostWithPort.split(':')[0].toLowerCase();
  return (
    isLoopbackHost(hostWithPort) ||
    hostname === '0.0.0.0' ||
    hostname.startsWith('10.') ||
    hostname.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
  );
}

function getConfiguredOriginHosts(cfg: ServerConfig): { hosts: Set<string>; origins: Set<string> } {
  const hosts = new Set<string>();
  const origins = new Set<string>();
  for (const candidate of [cfg.appUrl, cfg.renderExternalUrl, ...cfg.allowedOrigins]) {
    if (!candidate) continue;
    const normalizedCandidate = candidate.trim().replace(/\/+$/, '');
    const cleanOrigin = sanitizeOriginHeader(normalizedCandidate);
    if (!cleanOrigin) continue;
    try {
      const parsed = new URL(cleanOrigin);
      const cleanHost = validateSingleHost(parsed.host);
      if (cleanHost) {
        hosts.add(cleanHost);
        origins.add(cleanOrigin);
      }
    } catch {
      // Ignore malformed URL entries
    }
  }
  return { hosts, origins };
}

export function resolveTrustedRequestHost(headers: {
  host?: string | string[];
  'x-forwarded-host'?: string | string[];
}): string {
  const cfg = getServerConfig();
  const host = sanitizeHostHeader(headers.host, false);
  const fwdHost = sanitizeHostHeader(headers['x-forwarded-host'], true);
  const { hosts: configuredHosts } = getConfiguredOriginHosts(cfg);

  if (fwdHost) {
    if (configuredHosts.has(fwdHost)) {
      if (!host || isInternalProxyHost(host) || host === fwdHost || configuredHosts.has(host)) {
        return fwdHost;
      }
    }
    if (isLoopbackHost(fwdHost) && (!host || isInternalProxyHost(host))) {
      return fwdHost;
    }
  }

  if (host) {
    if (configuredHosts.has(host) || isLoopbackHost(host)) {
      return host;
    }
  }

  return '';
}

export function getAllowedOrigins(requestHost?: string): Set<string> {
  const cfg = getServerConfig();
  const { hosts: configuredHosts, origins: configuredOrigins } = getConfiguredOriginHosts(cfg);
  const allowed = new Set<string>(configuredOrigins);

  const cleanHost = sanitizeHostHeader(requestHost, false);
  if (cleanHost) {
    if (isLoopbackHost(cleanHost)) {
      allowed.add(`https://${cleanHost}`);
      allowed.add(`http://${cleanHost}`);
    } else if (configuredHosts.has(cleanHost)) {
      allowed.add(`https://${cleanHost}`);
    }
  }

  return allowed;
}
