import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Request, Response } from 'express';

function readServerSupabaseConfig(): { url: string; key: string } {
  const url = (
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const key = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  return { url, key };
}

export interface ExpressSupabaseContext {
  req: Request;
  res: Response;
}

export const createClient = ({
  req,
  res,
}: ExpressSupabaseContext): SupabaseClient | null => {
  const { url, key } = readServerSupabaseConfig();
  if (!url || !key) {
    return null;
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const isHttps = req.secure || forwardedProto === 'https';

  return createServerClient(url, key, {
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
