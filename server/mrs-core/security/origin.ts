/**
 * MRS Core — Centralized Host, Origin & CORS Security Validation
 * Enforces strict hostname/port sanitization and explicit origin trust boundaries.
 */

import { getServerConfig, ServerConfig } from '../config.js';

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
  } else if (labels.length === 1) {
    if (hostnameOnly !== 'localhost') return '';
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
  const candidates = [cfg.appUrl, cfg.renderExternalUrl, ...cfg.allowedOrigins];

  // If APP_URL is an AI Studio Cloud Run dev/shared URL, also permit its paired dev/pre host for the exact same applet hash
  if (cfg.appUrl) {
    const cleanAppUrl = cfg.appUrl.trim().replace(/\/+$/, '');
    const aisMatch = cleanAppUrl.match(/^https:\/\/ais-(dev|pre)-([a-z0-9-]+)\.([a-z0-9-]+\.run\.app)$/i);
    if (aisMatch) {
      const altMode = aisMatch[1].toLowerCase() === 'dev' ? 'pre' : 'dev';
      candidates.push(`https://ais-${altMode}-${aisMatch[2]}.${aisMatch[3]}`);
    }
  }

  for (const candidate of candidates) {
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

export interface CorsOriginDecision {
  hasOrigin: boolean;
  allowed: boolean;
  normalizedOrigin: string;
  trustedHost: string;
}

export function validateCorsOriginRequest(headers: {
  origin?: string | string[];
  host?: string | string[];
  'x-forwarded-host'?: string | string[];
}): CorsOriginDecision {
  const trustedHost = resolveTrustedRequestHost(headers);
  const rawOrigin = headers.origin;
  if (!rawOrigin) {
    return { hasOrigin: false, allowed: true, normalizedOrigin: '', trustedHost };
  }
  const normalizedOrigin = sanitizeOriginHeader(rawOrigin);
  if (!normalizedOrigin) {
    return { hasOrigin: true, allowed: false, normalizedOrigin: '', trustedHost };
  }
  const allowedOrigins = getAllowedOrigins(trustedHost);
  return {
    hasOrigin: true,
    allowed: allowedOrigins.has(normalizedOrigin),
    normalizedOrigin,
    trustedHost,
  };
}

export function isSameOriginRequest(headers: {
  origin?: string | string[];
  host?: string | string[];
  'x-forwarded-host'?: string | string[];
}): boolean {
  const rawOrigin = headers.origin;
  if (!rawOrigin) return true;
  const cleanOrigin = sanitizeOriginHeader(rawOrigin);
  if (!cleanOrigin) return false;
  const trustedHost = resolveTrustedRequestHost(headers);
  if (!trustedHost) return false;
  try {
    const originHost = new URL(cleanOrigin).host.toLowerCase();
    return originHost === trustedHost;
  } catch {
    return false;
  }
}
