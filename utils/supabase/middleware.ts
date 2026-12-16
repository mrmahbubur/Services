import type { NextFunction, Request, Response } from 'express';
import { createClient } from './server.js';

export const createMiddlewareClient = (req: Request, res: Response) => {
  return createClient({ req, res });
};

/**
 * Express middleware that attaches a request-scoped Supabase SSR client
 * to `res.locals.supabase` and refreshes active Supabase auth cookies when present.
 */
export async function supabaseSessionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const supabase = createClient({ req, res });
  res.locals.supabase = supabase;

  if (!supabase) {
    next();
    return;
  }

  const rawCookieHeader = req.headers.cookie || '';
  if (rawCookieHeader.includes('sb-')) {
    try {
      await supabase.auth.getUser();
    } catch {
      // Do not block non-Supabase routes if auth refresh encounters a transient issue
    }
  }

  next();
}
