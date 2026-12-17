import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;

function readBrowserSupabaseConfig(): { url: string; key: string } {
  const env = typeof import.meta !== 'undefined' ? (import.meta.env as Record<string, string | undefined>) : undefined;
  const url = (env?.VITE_SUPABASE_URL || env?.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (
    env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env?.VITE_SUPABASE_ANON_KEY ||
    env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  return { url, key };
}

export const createClient = (): SupabaseClient | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  if (browserClient) {
    return browserClient;
  }

  const { url, key } = readBrowserSupabaseConfig();
  if (!url || !key) {
    return null;
  }

  browserClient = createBrowserClient(url, key);
  return browserClient;
};
