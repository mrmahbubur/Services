import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from '@supabase/ssr';
import { fromSupabaseUrl } from '@supabase/server';
import {
  resolveEnv,
  verifyCredentials,
  createContextClient,
  createAdminClient,
  type VerifyCredentialsOptions,
} from '@supabase/server/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Request, Response } from 'express';

function sanitizeSecret(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || /[•*]/.test(trimmed)) return '';
  return trimmed;
}

export function readServerSupabaseConfig(): {
  url: string;
  publishableKey: string;
  secretKey: string;
  jwksUrl: string;
} {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const secretKey = sanitizeSecret(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const jwksUrl = (
    process.env.SUPABASE_JWKS_URL ||
    (url ? `${url.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json` : '')
  ).trim();
  return { url, publishableKey, secretKey, jwksUrl };
}

export function resolveSupabaseServerEnv() {
  const cfg = readServerSupabaseConfig();
  if (!cfg.url) {
    return resolveEnv();
  }

  let jwksOverride: URL | undefined;
  if (cfg.jwksUrl) {
    try {
      jwksOverride = new URL(cfg.jwksUrl);
    } catch {
      jwksOverride = undefined;
    }
  }

  return resolveEnv({
    url: cfg.url,
    publishableKeys: cfg.publishableKey ? { default: cfg.publishableKey } : {},
    secretKeys: cfg.secretKey ? { default: cfg.secretKey } : {},
    ...(jwksOverride ? { jwks: jwksOverride } : {}),
  });
}

export function createSupabaseContextClient(token?: string | null): SupabaseClient | null {
  const { data: env, error } = resolveSupabaseServerEnv();
  if (error || !env || !Object.keys(env.publishableKeys).length) {
    return null;
  }
  return createContextClient({
    ...(token ? { auth: { token } } : {}),
    env,
  });
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  const { data: env, error } = resolveSupabaseServerEnv();
  if (error || !env || !Object.keys(env.secretKeys).length) {
    return null;
  }
  return createAdminClient({ env });
}

export async function verifyExpressSupabaseAuth(
  req: Request,
  options: Omit<VerifyCredentialsOptions, 'env'> = { auth: 'user' }
) {
  const { data: env, error: envError } = resolveSupabaseServerEnv();
  if (envError || !env) {
    return { data: null, error: envError };
  }

  const authHeader = req.headers.authorization || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const headerApiKey = req.headers['apikey'];
  const apikey =
    typeof headerApiKey === 'string'
      ? headerApiKey
      : Array.isArray(headerApiKey)
      ? headerApiKey[0] ?? null
      : null;

  return verifyCredentials(
    {
      token: bearerMatch ? bearerMatch[1].trim() : null,
      apikey,
    },
    {
      ...options,
      issuer: options.issuer ?? fromSupabaseUrl(env.url),
      env,
    }
  );
}

export interface ExpressSupabaseContext {
  req: Request;
  res: Response;
}

export const createClient = ({
  req,
  res,
}: ExpressSupabaseContext): SupabaseClient | null => {
  const { url, publishableKey } = readServerSupabaseConfig();
  if (!url || !publishableKey) {
    return null;
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = req.secure || forwardedProto === 'https';

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(req.headers.cookie ?? '');
      },
      setAll(cookiesToSet, headers) {
        if (res.headersSent) {
          return;
        }
        if (headers) {
          for (const [headerName, headerValue] of Object.entries(headers)) {
            if (headerValue) {
              res.setHeader(headerName, headerValue);
            }
          }
        }
        for (const { name, value, options } of cookiesToSet) {
          const serialized = serializeCookieHeader(name, value, {
            path: '/',
            ...options,
            secure: isHttps ? true : Boolean(options?.secure),
            sameSite: isHttps ? 'none' : (options?.sameSite ?? 'lax'),
            ...(isHttps ? { partitioned: true } : {}),
          });
          res.append('Set-Cookie', serialized);
        }
      },
    },
  });
};
