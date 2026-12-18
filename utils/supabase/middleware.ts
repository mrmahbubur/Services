import type { NextFunction, Request, Response } from 'express';
import {
  createClient,
  createSupabaseAdminClient,
  createSupabaseContextClient,
  verifyExpressSupabaseAuth,
} from './server.js';

export const createMiddlewareClient = (req: Request, res: Response) => {
  return createClient({ req, res });
};

const STATIC_ASSET_EXT_RE = /\.(?:js|mjs|cjs|ts|tsx|jsx|css|scss|map|png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf|eot|webmanifest|json|xml|txt)$/i;

/**
 * Express middleware composing @supabase/ssr (cookie session refresh) and
 * @supabase/server (JWKS Bearer/API-key verification and admin/context clients).
 */
export async function supabaseSessionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const reqPath = req.path || '';
  if (
    !reqPath.startsWith('/api/') &&
    (reqPath.startsWith('/@') ||
      reqPath.startsWith('/node_modules/') ||
      reqPath.startsWith('/src/') ||
      reqPath.startsWith('/utils/') ||
      reqPath.startsWith('/lib/') ||
      reqPath.startsWith('/assets/') ||
      reqPath.startsWith('/brand/') ||
      STATIC_ASSET_EXT_RE.test(reqPath))
  ) {
    return next();
  }

  const supabase = createClient({ req, res });
  res.locals.supabase = supabase;
  res.locals.supabaseAdmin = createSupabaseAdminClient();

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ') || req.headers['apikey']) {
    try {
      const { data: verified } = await verifyExpressSupabaseAuth(req, {
        auth: ['user', 'publishable', 'secret'],
      });
      if (verified) {
        res.locals.supabaseAuth = verified;
        if (verified.token) {
          res.locals.supabase = createSupabaseContextClient(verified.token) ?? supabase;
        }
      }
    } catch {
      // Non-Supabase Authorization tokens (such as M R S client/admin session tokens) fall through safely
    }
  }

  if (supabase) {
    const rawCookieHeader = req.headers.cookie || '';
    if (rawCookieHeader.includes('sb-')) {
      try {
        await supabase.auth.getUser();
      } catch {
        // Do not block non-Supabase routes if auth refresh encounters a transient issue
      }
    }
  }

  next();
}
