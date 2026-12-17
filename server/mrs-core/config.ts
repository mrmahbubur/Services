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
  supabaseServiceRoleKey: string;
  supabaseJwksUrl: string;
  allowedOrigins: string[];
}

function sanitizeSecretEnv(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || /[•*]/.test(trimmed)) return '';
  return trimmed;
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
    supabaseUrl: (
      process.env.SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      ''
    ).trim(),
    supabaseKey: (
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim(),
    supabaseServiceRoleKey: sanitizeSecretEnv(
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    supabaseJwksUrl: (
      process.env.SUPABASE_JWKS_URL ||
      ((process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)
        ? `${(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json`
        : '')
    ).trim(),
    allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

export {
  sanitizeOriginHeader,
  sanitizeHostHeader,
  resolveTrustedRequestHost,
  getAllowedOrigins,
  validateCorsOriginRequest,
  isSameOriginRequest,
  type CorsOriginDecision,
} from './security/origin.js';
