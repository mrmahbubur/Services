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

/**
 * Express middleware composing @supabase/ssr (cookie session refresh) and
 * @supabase/server (JWKS Bearer/API-key verification and admin/context clients).
 */
export async function supabaseSessionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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
