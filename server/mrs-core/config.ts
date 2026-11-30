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

export function sanitizeHostHeader(raw?: string | string[], allowCommaList = false): string {
  if (!raw) return '';
  const rawStr = Array.isArray(raw) ? (allowCommaList ? raw[0] : '') : raw;
  if (!rawStr) return '';
  if (!allowCommaList && rawStr.includes(',')) return '';
  const value = rawStr.split(',')[0].trim().toLowerCase();
  if (!value || !STRICT_HOST_RE.test(value)) return '';
  const hostnameOnly = value.split(':')[0];
  if (
    !hostnameOnly ||
    hostnameOnly.startsWith('.') ||
    hostnameOnly.endsWith('.') ||
    hostnameOnly.includes('..')
  ) {
    return '';
  }
  try {
    const parsed = new URL(`https://${value}`);
    const parsedHostname = parsed.hostname.toLowerCase();
    const expected = parsed.port ? `${parsedHostname}:${parsed.port}` : parsedHostname;
    return expected === value ? value : '';
  } catch {
    return '';
  }
}

function isInternalProxyHost(hostWithPort: string): boolean {
  const hostname = hostWithPort.split(':')[0].toLowerCase();
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.startsWith('10.') ||
    hostname.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
  );
}

function isPlatformHostedDomain(hostWithPort: string): boolean {
  const hostname = hostWithPort.split(':')[0].toLowerCase();
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.run.app') ||
    hostname.endsWith('.onrender.com')
  );
}

export function resolveTrustedRequestHost(headers: {
  host?: string | string[];
  'x-forwarded-host'?: string | string[];
}): string {
  const cfg = getServerConfig();
  const host = sanitizeHostHeader(headers.host, false);
  const fwdHost = sanitizeHostHeader(headers['x-forwarded-host'], true);

  const configuredHosts = new Set<string>();
  for (const candidate of [cfg.appUrl, cfg.renderExternalUrl, ...cfg.allowedOrigins]) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      configuredHosts.add(parsed.host.toLowerCase());
    } catch {
      // Ignore malformed URL entries
    }
  }

  if (fwdHost) {
    if (fwdHost === host && (!cfg.isProduction || configuredHosts.size === 0 || configuredHosts.has(fwdHost) || isPlatformHostedDomain(fwdHost))) {
      return fwdHost;
    }
    if (configuredHosts.has(fwdHost)) {
      return fwdHost;
    }
    if (
      (!host || isInternalProxyHost(host) || isPlatformHostedDomain(host)) &&
      isPlatformHostedDomain(fwdHost)
    ) {
      return fwdHost;
    }
  }

  if (
    cfg.isProduction &&
    configuredHosts.size > 0 &&
    host &&
    !configuredHosts.has(host) &&
    !isInternalProxyHost(host) &&
    !isPlatformHostedDomain(host)
  ) {
    return '';
  }

  return host;
}

export function getAllowedOrigins(requestHost?: string): Set<string> {
  const cfg = getServerConfig();
  const allowed = new Set<string>();

  const cleanHost = sanitizeHostHeader(requestHost);
  if (cleanHost) {
    allowed.add(`https://${cleanHost}`);
    allowed.add(`http://${cleanHost}`);
  }

  for (const candidate of [cfg.appUrl, cfg.renderExternalUrl, ...cfg.allowedOrigins]) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        allowed.add(parsed.origin.toLowerCase());
      }
    } catch {
      // Ignore malformed URL entries
    }
  }

  return allowed;
}
