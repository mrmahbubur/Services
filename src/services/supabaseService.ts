import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createClient as createSsrBrowserClient } from '../../utils/supabase/client';

export interface SupabaseConfig {
  url?: string;
  anonKey?: string;
  serviceRoleKey?: string;
  isConnected: boolean;
  syncEnabled: boolean;
  tableCount?: number;
}

const env = typeof import.meta !== 'undefined' ? (import.meta.env as Record<string, string | undefined>) : undefined;
const supabaseUrl = (env?.VITE_SUPABASE_URL || env?.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseAnonKey = (
  env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env?.VITE_SUPABASE_ANON_KEY ||
  env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

// Client-side Supabase instance (backed by @supabase/ssr browser helper when running in browser)
let supabaseClient: SupabaseClient | null = createSsrBrowserClient();

if (!supabaseClient && typeof window !== 'undefined' && supabaseUrl && supabaseAnonKey) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  } catch (err) {
    console.warn('Supabase client initialization deferred:', err);
  }
}

export const getSupabaseClient = (): SupabaseClient | null =>
  supabaseClient || createSsrBrowserClient();

/**
 * Checks connection to configured Supabase database
 */
export async function testSupabaseConnection(url?: string, key?: string): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const targetUrl = (url || supabaseUrl).trim();
  const targetKey = (key || supabaseAnonKey).trim();

  if (!targetUrl || !targetKey) {
    return {
      ok: false,
      message: 'Supabase credentials not configured in environment (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).',
      latencyMs: 0,
    };
  }

  const start = Date.now();
  try {
    const client = (!url && !key && getSupabaseClient()) || createClient(targetUrl, targetKey);
    const { error } = await client.from('mrs_orders').select('order_id').limit(1);
    const latencyMs = Date.now() - start;

    const isMissingTable =
      error?.code === 'PGRST116' ||
      error?.code === 'PGRST205' ||
      error?.message?.includes('relation "mrs_orders" does not exist') ||
      error?.message?.includes('schema cache');

    if (error && !isMissingTable) {
      return { ok: false, message: `Supabase query rejected: ${error.message}`, latencyMs };
    }

    if (isMissingTable) {
      return {
        ok: true,
        message: 'Connected to Supabase PostgreSQL cluster. Run the SQL migration below in Supabase SQL Editor to create the mrs_* tables.',
        latencyMs,
      };
    }

    return {
      ok: true,
      message: 'Connected to Supabase PostgreSQL cluster with active RLS policy enforcement.',
      latencyMs,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err.message || 'Network error reaching Supabase endpoint.',
      latencyMs: Date.now() - start,
    };
  }
}

/**
 * Authoritative Supabase DDL Migration Script
 * Paste into Supabase SQL Editor to provision all tables, indexes, triggers, and strict RLS policies.
 */
export const SUPABASE_SQL_SCHEMA = `-- M R S Services Authoritative Database Schema for Supabase (PostgreSQL)
-- Version 3.0 (Dual-Persistence Mirror + Strict Row-Level Security)

CREATE OR REPLACE FUNCTION public.mrs_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.mrs_clients (
  client_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  whatsapp TEXT,
  country TEXT,
  pin_hash TEXT NOT NULL,
  login_failures INT NOT NULL DEFAULT 0,
  lockout_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mrs_orders (
  order_id TEXT PRIMARY KEY,
  client_id TEXT REFERENCES public.mrs_clients(client_id) ON DELETE SET NULL,
  service_id TEXT NOT NULL,
  service_name TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'awaiting_payment',
  status TEXT NOT NULL DEFAULT 'Awaiting Payment',
  details TEXT,
  coupon_code TEXT,
  is_rush BOOLEAN NOT NULL DEFAULT FALSE,
  no_ai BOOLEAN NOT NULL DEFAULT FALSE,
  plan_months INT,
  intake JSONB NOT NULL DEFAULT '{}'::jsonb,
  revisions_total INT NOT NULL DEFAULT 2,
  revisions_used INT NOT NULL DEFAULT 0,
  deliverables_locked BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mrs_invoices (
  invoice_id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES public.mrs_orders(order_id) ON DELETE SET NULL,
  client_id TEXT REFERENCES public.mrs_clients(client_id) ON DELETE SET NULL,
  amount_usd NUMERIC(10, 2) NOT NULL,
  amount_bdt NUMERIC(10, 2) NOT NULL,
  amount_due NUMERIC(10, 2) NOT NULL,
  total_paid NUMERIC(10, 2) NOT NULL DEFAULT 0,
  usd_to_bdt_rate NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_reference_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'awaiting_payment',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mrs_payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT REFERENCES public.mrs_invoices(invoice_id) ON DELETE SET NULL,
  order_id TEXT REFERENCES public.mrs_orders(order_id) ON DELETE SET NULL,
  client_id TEXT REFERENCES public.mrs_clients(client_id) ON DELETE SET NULL,
  method_id TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  normalized_trx_id TEXT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sender_mask TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'awaiting_ledger',
  check_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence_files JSONB NOT NULL DEFAULT '[]'::jsonb,
  decision_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mrs_deliverables (
  id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES public.mrs_orders(order_id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  summary TEXT,
  format TEXT NOT NULL DEFAULT 'markdown',
  file_name TEXT NOT NULL,
  watermark TEXT,
  locked BOOLEAN NOT NULL DEFAULT TRUE,
  content_preview TEXT,
  content_final TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mrs_audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  detail TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mrs_store_records (
  collection TEXT NOT NULL,
  record_id TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection, record_id)
);

-- Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_mrs_orders_client_id ON public.mrs_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_mrs_orders_state ON public.mrs_orders(state);
CREATE INDEX IF NOT EXISTS idx_mrs_invoices_order_id ON public.mrs_invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_mrs_payments_order_id ON public.mrs_payments(order_id);
CREATE INDEX IF NOT EXISTS idx_mrs_payments_trx ON public.mrs_payments(normalized_trx_id);
CREATE INDEX IF NOT EXISTS idx_mrs_deliverables_order_id ON public.mrs_deliverables(order_id);
CREATE INDEX IF NOT EXISTS idx_mrs_store_records_col ON public.mrs_store_records(collection);

-- Updated-At Triggers
DROP TRIGGER IF EXISTS trg_mrs_clients_updated ON public.mrs_clients;
CREATE TRIGGER trg_mrs_clients_updated BEFORE UPDATE ON public.mrs_clients FOR EACH ROW EXECUTE FUNCTION public.mrs_set_updated_at();

DROP TRIGGER IF EXISTS trg_mrs_orders_updated ON public.mrs_orders;
CREATE TRIGGER trg_mrs_orders_updated BEFORE UPDATE ON public.mrs_orders FOR EACH ROW EXECUTE FUNCTION public.mrs_set_updated_at();

DROP TRIGGER IF EXISTS trg_mrs_invoices_updated ON public.mrs_invoices;
CREATE TRIGGER trg_mrs_invoices_updated BEFORE UPDATE ON public.mrs_invoices FOR EACH ROW EXECUTE FUNCTION public.mrs_set_updated_at();

DROP TRIGGER IF EXISTS trg_mrs_payments_updated ON public.mrs_payments;
CREATE TRIGGER trg_mrs_payments_updated BEFORE UPDATE ON public.mrs_payments FOR EACH ROW EXECUTE FUNCTION public.mrs_set_updated_at();

DROP TRIGGER IF EXISTS trg_mrs_store_records_updated ON public.mrs_store_records;
CREATE TRIGGER trg_mrs_store_records_updated BEFORE UPDATE ON public.mrs_store_records FOR EACH ROW EXECUTE FUNCTION public.mrs_set_updated_at();

-- Enable Strict Row-Level Security (RLS)
ALTER TABLE public.mrs_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_store_records ENABLE ROW LEVEL SECURITY;

-- Service Role Policies (Server-Side Express Engine)
DROP POLICY IF EXISTS mrs_clients_service_all ON public.mrs_clients;
CREATE POLICY mrs_clients_service_all ON public.mrs_clients FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS mrs_orders_service_all ON public.mrs_orders;
CREATE POLICY mrs_orders_service_all ON public.mrs_orders FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS mrs_invoices_service_all ON public.mrs_invoices;
CREATE POLICY mrs_invoices_service_all ON public.mrs_invoices FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS mrs_payments_service_all ON public.mrs_payments;
CREATE POLICY mrs_payments_service_all ON public.mrs_payments FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS mrs_deliverables_service_all ON public.mrs_deliverables;
CREATE POLICY mrs_deliverables_service_all ON public.mrs_deliverables FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS mrs_audit_logs_service_all ON public.mrs_audit_logs;
CREATE POLICY mrs_audit_logs_service_all ON public.mrs_audit_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS mrs_store_records_service_all ON public.mrs_store_records;
CREATE POLICY mrs_store_records_service_all ON public.mrs_store_records FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Authenticated Client Self-Read Policies (when signed in via Supabase Auth)
DROP POLICY IF EXISTS mrs_clients_self_read ON public.mrs_clients;
CREATE POLICY mrs_clients_self_read ON public.mrs_clients
  FOR SELECT TO authenticated
  USING (LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS mrs_orders_self_read ON public.mrs_orders;
CREATE POLICY mrs_orders_self_read ON public.mrs_orders
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.mrs_clients c
      WHERE c.client_id = mrs_orders.client_id
        AND LOWER(c.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );
`;
