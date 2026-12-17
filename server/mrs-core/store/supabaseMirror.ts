import {
  createAdminClient,
  createContextClient,
  resolveEnv,
} from '@supabase/server/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getServerConfig } from '../config.js';
import type { IStore, ITransaction } from './index.js';

export const SUPABASE_TABLE_NAMES = [
  'mrs_orders',
  'mrs_clients',
  'mrs_invoices',
  'mrs_payments',
  'mrs_deliverables',
  'mrs_audit_logs',
  'mrs_store_records',
] as const;

export type SupabaseTableName = (typeof SUPABASE_TABLE_NAMES)[number];

export interface SupabaseTableDiagnostic {
  name: SupabaseTableName;
  exists: boolean;
  rowCount: number | null;
  status: 'ready' | 'rls_locked' | 'missing' | 'error';
  detail?: string;
}

export interface SupabaseDiagnostics {
  configured: boolean;
  reachable: boolean;
  latencyMs: number;
  projectRef: string | null;
  url: string | null;
  serviceRoleConfigured: boolean;
  jwksConfigured: boolean;
  supabaseServerReady: boolean;
  schemaReady: boolean;
  syncActive: boolean;
  database: 'PostgreSQL';
  rlsEnabled: boolean;
  tables: SupabaseTableDiagnostic[];
  lastSyncAt: string | null;
  lastSyncError: string | null;
  syncedCount: number;
}

export interface SupabaseSyncResult {
  ok: boolean;
  syncedCount: number;
  tableCounts: Record<string, number>;
  error?: string;
  hint?: string;
}

const MIRRORED_COLLECTIONS = [
  'clients',
  'orders',
  'invoices',
  'payments',
  'deliverables',
  'messages',
  'subscriptions',
  'audit',
  'reviews',
  'support_tickets',
  'expenses',
  'services',
  'settings',
  'contact_inquiries',
] as const;

let cachedAdminUrl = '';
let cachedAdminKey = '';
let cachedAdminClient: SupabaseClient | null = null;

let lastSyncAt: string | null = null;
let lastSyncError: string | null = null;
let totalSyncedCount = 0;
let schemaMissingNotified = false;

export function extractSupabaseProjectRef(url: string): string | null {
  try {
    const parsed = new URL(url);
    const match = parsed.hostname.match(/^([a-z0-9-]+)\.supabase\.co$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function getServerSupabaseClient(preferServiceRole = true): {
  client: SupabaseClient | null;
  url: string;
  usingServiceRole: boolean;
  jwksConfigured: boolean;
} {
  const cfg = getServerConfig();
  const url = cfg.supabaseUrl;
  const wantSecret = Boolean(preferServiceRole && cfg.supabaseServiceRoleKey);
  const key = wantSecret ? cfg.supabaseServiceRoleKey : cfg.supabaseKey;

  let jwksOverride: URL | undefined;
  if (cfg.supabaseJwksUrl) {
    try {
      jwksOverride = new URL(cfg.supabaseJwksUrl);
    } catch {
      jwksOverride = undefined;
    }
  }

  const resolved = url
    ? resolveEnv({
        url,
        publishableKeys: cfg.supabaseKey ? { default: cfg.supabaseKey } : {},
        secretKeys: cfg.supabaseServiceRoleKey
          ? { default: cfg.supabaseServiceRoleKey }
          : {},
        ...(jwksOverride ? { jwks: jwksOverride } : {}),
      })
    : { data: null, error: null };
  const jwksConfigured = Boolean(resolved.data?.jwks);

  if (!url || !key) {
    return { client: null, url, usingServiceRole: false, jwksConfigured };
  }

  if (cachedAdminClient && cachedAdminUrl === url && cachedAdminKey === key) {
    return {
      client: cachedAdminClient,
      url,
      usingServiceRole: wantSecret,
      jwksConfigured,
    };
  }

  if (resolved.data) {
    try {
      cachedAdminClient = wantSecret
        ? createAdminClient({ env: resolved.data })
        : createContextClient({ env: resolved.data });
    } catch {
      cachedAdminClient = createClient(url, key, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      });
    }
  } else {
    cachedAdminClient = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  cachedAdminUrl = url;
  cachedAdminKey = key;

  return {
    client: cachedAdminClient,
    url,
    usingServiceRole: wantSecret,
    jwksConfigured,
  };
}

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    /schema cache|does not exist/i.test(msg)
  );
}

function isRlsOrPermissionError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return (
    code === '42501' ||
    code === 'PGRST301' ||
    /permission denied|row-level security|JWT|not authorized/i.test(msg)
  );
}

export async function probeSupabaseStatus(): Promise<SupabaseDiagnostics> {
  const cfg = getServerConfig();
  const url = cfg.supabaseUrl;
  const serviceRoleConfigured = Boolean(cfg.supabaseServiceRoleKey);
  const configured = Boolean(url && (cfg.supabaseKey || cfg.supabaseServiceRoleKey));
  const projectRef = url ? extractSupabaseProjectRef(url) : null;

  if (!configured) {
    return {
      configured: false,
      reachable: false,
      latencyMs: 0,
      projectRef,
      url: null,
      serviceRoleConfigured,
      jwksConfigured: false,
      supabaseServerReady: false,
      schemaReady: false,
      syncActive: false,
      database: 'PostgreSQL',
      rlsEnabled: true,
      tables: SUPABASE_TABLE_NAMES.map((name) => ({
        name,
        exists: false,
        rowCount: null,
        status: 'missing',
      })),
      lastSyncAt,
      lastSyncError,
      syncedCount: totalSyncedCount,
    };
  }

  const { client, jwksConfigured } = getServerSupabaseClient(true);
  if (!client) {
    return {
      configured: false,
      reachable: false,
      latencyMs: 0,
      projectRef,
      url: projectRef ? `https://${projectRef}.supabase.co` : url,
      serviceRoleConfigured,
      jwksConfigured,
      supabaseServerReady: false,
      schemaReady: false,
      syncActive: false,
      database: 'PostgreSQL',
      rlsEnabled: true,
      tables: [],
      lastSyncAt,
      lastSyncError,
      syncedCount: totalSyncedCount,
    };
  }

  const start = Date.now();
  let reachable = false;

  const tables = await Promise.all(
    SUPABASE_TABLE_NAMES.map(async (name): Promise<SupabaseTableDiagnostic> => {
      try {
        const { count, error } = await client
          .from(name)
          .select('*', { count: 'exact' })
          .limit(1);

        if (!error) {
          reachable = true;
          return {
            name,
            exists: true,
            rowCount: typeof count === 'number' ? count : 0,
            status: 'ready',
          };
        }

        if (isMissingTableError(error)) {
          reachable = true;
          return {
            name,
            exists: false,
            rowCount: null,
            status: 'missing',
            detail: 'Table not yet created in Supabase',
          };
        }

        if (isRlsOrPermissionError(error)) {
          reachable = true;
          return {
            name,
            exists: true,
            rowCount: null,
            status: 'rls_locked',
            detail: 'Protected by Row-Level Security',
          };
        }

        return {
          name,
          exists: false,
          rowCount: null,
          status: 'error',
          detail: error.message || 'Query error',
        };
      } catch (err: any) {
        return {
          name,
          exists: false,
          rowCount: null,
          status: 'error',
          detail: err?.message || 'Network unreachable',
        };
      }
    })
  );

  const latencyMs = Date.now() - start;
  const schemaReady = tables.length > 0 && tables.every((t) => t.exists);
  const syncActive = Boolean(configured && reachable && schemaReady && serviceRoleConfigured);

  return {
    configured,
    reachable,
    latencyMs,
    projectRef,
    url: projectRef ? `https://${projectRef}.supabase.co` : url,
    serviceRoleConfigured,
    jwksConfigured,
    supabaseServerReady: Boolean(configured && jwksConfigured),
    schemaReady,
    syncActive,
    database: 'PostgreSQL',
    rlsEnabled: true,
    tables,
    lastSyncAt,
    lastSyncError,
    syncedCount: totalSyncedCount,
  };
}

function buildStructuredRow(collection: string, id: string, doc: any): {
  table: SupabaseTableName;
  conflictColumn: string;
  row: Record<string, any>;
} | null {
  if (!doc || typeof doc !== 'object') return null;

  switch (collection) {
    case 'clients':
      return {
        table: 'mrs_clients',
        conflictColumn: 'client_id',
        row: {
          client_id: String(doc.clientId || id),
          name: String(doc.name || 'Client'),
          email: String(doc.email || `${id}@client.local`),
          whatsapp: doc.whatsapp ? String(doc.whatsapp) : null,
          country: doc.country ? String(doc.country) : null,
          pin_hash: String(doc.pinHash || 'server_managed'),
          login_failures: Number(doc.failedAttempts ?? doc.loginFailures ?? 0),
          lockout_until: doc.lockoutUntil || null,
          created_at: doc.createdAt || new Date().toISOString(),
          updated_at: doc.updatedAt || new Date().toISOString(),
        },
      };
    case 'orders':
      return {
        table: 'mrs_orders',
        conflictColumn: 'order_id',
        row: {
          order_id: String(doc.orderId || id),
          client_id: doc.clientId ? String(doc.clientId) : null,
          service_id: String(doc.serviceId || 'general'),
          service_name: String(doc.serviceName || doc.serviceTitle || 'M R S Service'),
          state: String(doc.state || 'awaiting_payment'),
          status: String(doc.status || 'Awaiting Payment'),
          details: doc.details ? String(doc.details) : null,
          coupon_code: doc.couponCode ? String(doc.couponCode) : null,
          is_rush: Boolean(doc.isRush),
          no_ai: Boolean(doc.noAi),
          plan_months: typeof doc.planMonths === 'number' ? doc.planMonths : null,
          intake: doc.intake && typeof doc.intake === 'object' ? doc.intake : {},
          revisions_total: Number(doc.revisionsTotal ?? 2),
          revisions_used: Number(doc.revisionsUsed ?? 0),
          deliverables_locked: doc.deliverablesLocked !== false,
          created_at: doc.createdAt || new Date().toISOString(),
          updated_at: doc.updatedAt || new Date().toISOString(),
        },
      };
    case 'invoices':
      return {
        table: 'mrs_invoices',
        conflictColumn: 'invoice_id',
        row: {
          invoice_id: String(doc.invoiceId || doc.invoiceNumber || id),
          order_id: doc.orderId ? String(doc.orderId) : null,
          client_id: doc.clientId ? String(doc.clientId) : null,
          amount_usd: Number(doc.amountUSD ?? 0),
          amount_bdt: Number(doc.amountBDT ?? 0),
          amount_due: Number(doc.amountDue ?? doc.amountUSD ?? 0),
          total_paid: Number(doc.totalPaid ?? 0),
          usd_to_bdt_rate: Number(doc.usdToBdtRate ?? doc.exchangeRate ?? 100),
          currency: String(doc.currency || 'USD'),
          payment_reference_code: String(doc.paymentReferenceCode || doc.reference || doc.invoiceId || id),
          status: String(doc.status || 'awaiting_payment'),
          created_at: doc.createdAt || doc.issuedDate || new Date().toISOString(),
          updated_at: doc.updatedAt || new Date().toISOString(),
        },
      };
    case 'payments':
      return {
        table: 'mrs_payments',
        conflictColumn: 'id',
        row: {
          id: String(doc.id || doc.paymentId || id),
          invoice_id: doc.invoiceId ? String(doc.invoiceId) : null,
          order_id: doc.orderId ? String(doc.orderId) : null,
          client_id: doc.clientId ? String(doc.clientId) : null,
          method_id: String(doc.methodId || doc.method || 'manual'),
          transaction_id: String(doc.transactionId || doc.trxId || id),
          normalized_trx_id: String(doc.normalizedTrxId || doc.transactionId || doc.trxId || id),
          amount: Number(doc.amount ?? 0),
          currency: String(doc.currency || 'USD'),
          paid_at: doc.paidAt || doc.createdAt || new Date().toISOString(),
          sender_mask: doc.senderMask ? String(doc.senderMask) : null,
          note: doc.note ? String(doc.note) : null,
          status: String(doc.status || 'awaiting_ledger'),
          check_results: Array.isArray(doc.checkResults) ? doc.checkResults : [],
          evidence_files: Array.isArray(doc.evidenceFiles) ? doc.evidenceFiles : [],
          decision_reason: doc.decisionReason ? String(doc.decisionReason) : null,
          created_at: doc.createdAt || new Date().toISOString(),
          updated_at: doc.updatedAt || new Date().toISOString(),
        },
      };
    case 'deliverables':
      return {
        table: 'mrs_deliverables',
        conflictColumn: 'id',
        row: {
          id: String(doc.id || id),
          order_id: doc.orderId ? String(doc.orderId) : null,
          title: String(doc.title || 'Deliverable'),
          summary: doc.summary ? String(doc.summary) : null,
          format: String(doc.format || 'markdown'),
          file_name: String(doc.fileName || `${id}.md`),
          watermark: doc.watermark ? String(doc.watermark) : null,
          locked: Boolean(doc.locked),
          content_preview: doc.contentPreview ? String(doc.contentPreview) : null,
          content_final: doc.contentFinal || doc.content ? String(doc.contentFinal || doc.content) : null,
          created_at: doc.createdAt || doc.deliveredAt || new Date().toISOString(),
        },
      };
    case 'audit':
      return {
        table: 'mrs_audit_logs',
        conflictColumn: 'id',
        row: {
          id: String(doc.id || id),
          action: String(doc.action || 'event'),
          actor: String(doc.actor || doc.performedBy || 'system'),
          detail: doc.detail || doc.details ? String(doc.detail || doc.details) : null,
          ip_address: doc.ipAddress ? String(doc.ipAddress) : null,
          created_at: doc.createdAt || doc.timestamp || new Date().toISOString(),
        },
      };
    default:
      return null;
  }
}

function shouldMirrorCollection(collection: string, id: string): boolean {
  if (collection === 'config' && id === 'admin_auth') return false;
  return (
    MIRRORED_COLLECTIONS.includes(collection as any) ||
    collection === 'config'
  );
}

async function mirrorDocumentToSupabase(collection: string, id: string, doc: any): Promise<void> {
  if (!shouldMirrorCollection(collection, id)) return;
  const { client, usingServiceRole } = getServerSupabaseClient(true);
  if (!client || !usingServiceRole) return;

  try {
    const kvRes = await client.from('mrs_store_records').upsert(
      {
        collection,
        record_id: id,
        data: doc,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'collection,record_id' }
    );

    if (kvRes.error) {
      if (isMissingTableError(kvRes.error)) {
        if (!schemaMissingNotified) {
          schemaMissingNotified = true;
          console.info('[M R S Supabase] Schema tables not initialized yet; run the SQL migration in Admin -> Supabase.');
        }
        lastSyncError = 'Schema tables not initialized yet in Supabase SQL Editor.';
        return;
      }
      lastSyncError = kvRes.error.message;
      return;
    }

    const structured = buildStructuredRow(collection, id, doc);
    if (structured) {
      const structRes = await client
        .from(structured.table)
        .upsert(structured.row, { onConflict: structured.conflictColumn });
      if (structRes.error && !isMissingTableError(structRes.error)) {
        // Ignore FK order races during incremental single writes since mrs_store_records always succeeds
        if (!/foreign key constraint/i.test(structRes.error.message || '')) {
          lastSyncError = structRes.error.message;
        }
      }
    }

    lastSyncAt = new Date().toISOString();
    lastSyncError = null;
    totalSyncedCount += 1;
  } catch (err: any) {
    lastSyncError = err?.message || 'Supabase replication error';
  }
}

async function mirrorDeleteToSupabase(collection: string, id: string): Promise<void> {
  if (!shouldMirrorCollection(collection, id)) return;
  const { client, usingServiceRole } = getServerSupabaseClient(true);
  if (!client || !usingServiceRole) return;

  try {
    await client
      .from('mrs_store_records')
      .delete()
      .eq('collection', collection)
      .eq('record_id', id);

    const tableMap: Record<string, { table: SupabaseTableName; keyCol: string }> = {
      clients: { table: 'mrs_clients', keyCol: 'client_id' },
      orders: { table: 'mrs_orders', keyCol: 'order_id' },
      invoices: { table: 'mrs_invoices', keyCol: 'invoice_id' },
      payments: { table: 'mrs_payments', keyCol: 'id' },
      deliverables: { table: 'mrs_deliverables', keyCol: 'id' },
      audit: { table: 'mrs_audit_logs', keyCol: 'id' },
    };
    const mapped = tableMap[collection];
    if (mapped) {
      await client.from(mapped.table).delete().eq(mapped.keyCol, id);
    }
    lastSyncAt = new Date().toISOString();
  } catch {
    // Non-fatal async cleanup
  }
}

function extractRecordId(collection: string, doc: any, fallbackIndex: number): string {
  if (!doc || typeof doc !== 'object') return `rec_${fallbackIndex}`;
  return String(
    doc.id ||
      doc.orderId ||
      doc.invoiceId ||
      doc.clientId ||
      doc.paymentId ||
      doc.serviceId ||
      doc.subscriptionId ||
      `rec_${fallbackIndex}`
  );
}

export async function backfillStoreToSupabase(store: IStore): Promise<SupabaseSyncResult> {
  const { client, usingServiceRole } = getServerSupabaseClient(true);
  if (!getServerConfig().supabaseUrl) {
    return {
      ok: false,
      syncedCount: 0,
      tableCounts: {},
      error: 'Supabase URL is not configured.',
    };
  }
  if (!client || !usingServiceRole) {
    return {
      ok: false,
      syncedCount: 0,
      tableCounts: {},
      error: 'SUPABASE_SERVICE_ROLE_KEY is not configured in server Secrets.',
      hint: 'Add SUPABASE_SERVICE_ROLE_KEY to your server environment secrets to authorize backend PostgreSQL writes while keeping RLS strict.',
    };
  }

  const probe = await probeSupabaseStatus();
  if (!probe.reachable) {
    return {
      ok: false,
      syncedCount: 0,
      tableCounts: {},
      error: 'Supabase endpoint is unreachable from this server.',
    };
  }
  if (!probe.schemaReady) {
    return {
      ok: false,
      syncedCount: 0,
      tableCounts: {},
      error: 'One or more mrs_* tables are missing in Supabase PostgreSQL.',
      hint: 'Copy the SQL Migration DDL below and execute it in your Supabase SQL Editor first.',
    };
  }

  const tableCounts: Record<string, number> = {};
  let syncedCount = 0;

  // Ordered so FK targets (clients -> orders -> invoices -> payments/deliverables) sync cleanly
  for (const collection of MIRRORED_COLLECTIONS) {
    const items = await store.list<any>(collection);
    if (!items.length) {
      tableCounts[collection] = 0;
      continue;
    }

    const kvRows = items.map((doc, idx) => ({
      collection,
      record_id: extractRecordId(collection, doc, idx),
      data: doc,
      updated_at: new Date().toISOString(),
    }));

    const { error: kvError } = await client
      .from('mrs_store_records')
      .upsert(kvRows, { onConflict: 'collection,record_id' });

    if (kvError) {
      lastSyncError = kvError.message;
      return {
        ok: false,
        syncedCount,
        tableCounts,
        error: `Failed syncing ${collection}: ${kvError.message}`,
      };
    }

    const structuredRows = items
      .map((doc, idx) => buildStructuredRow(collection, extractRecordId(collection, doc, idx), doc))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (structuredRows.length > 0) {
      const targetTable = structuredRows[0].table;
      const conflictCol = structuredRows[0].conflictColumn;
      const { error: structError } = await client
        .from(targetTable)
        .upsert(
          structuredRows.map((s) => s.row),
          { onConflict: conflictCol }
        );
      if (structError && !/foreign key constraint/i.test(structError.message || '')) {
        lastSyncError = structError.message;
      }
    }

    tableCounts[collection] = items.length;
    syncedCount += items.length;
  }

  lastSyncAt = new Date().toISOString();
  lastSyncError = null;
  totalSyncedCount = syncedCount;

  return {
    ok: true,
    syncedCount,
    tableCounts,
  };
}

/**
 * Wraps any IStore (FirestoreStore or FileStore) so writes asynchronously
 * mirror to Supabase PostgreSQL when SUPABASE_SERVICE_ROLE_KEY & schema exist.
 */
export class ReplicatedStore implements IStore {
  constructor(private primary: IStore) {}

  isDurable(): boolean {
    return this.primary.isDurable();
  }

  isCloudConnected(): boolean {
    return typeof this.primary.isCloudConnected === 'function'
      ? this.primary.isCloudConnected()
      : this.primary.isDurable();
  }

  async get<T>(collection: string, id: string): Promise<T | null> {
    return this.primary.get<T>(collection, id);
  }

  async list<T>(collection: string, filter?: (item: T) => boolean): Promise<T[]> {
    return this.primary.list<T>(collection, filter);
  }

  async set<T>(collection: string, id: string, data: T): Promise<void> {
    await this.primary.set<T>(collection, id, data);
    void mirrorDocumentToSupabase(collection, id, data);
  }

  async update<T>(collection: string, id: string, partial: Partial<T>): Promise<void> {
    await this.primary.update<T>(collection, id, partial);
    const merged = await this.primary.get<T>(collection, id);
    if (merged) {
      void mirrorDocumentToSupabase(collection, id, merged);
    }
  }

  async delete(collection: string, id: string): Promise<void> {
    await this.primary.delete(collection, id);
    void mirrorDeleteToSupabase(collection, id);
  }

  async transaction<R>(fn: (txn: ITransaction) => Promise<R>): Promise<R> {
    const touched: Array<{ collection: string; id: string }> = [];
    const result = await this.primary.transaction(async (innerTxn) => {
      const wrappedTxn: ITransaction = {
        get: (collection, id) => innerTxn.get(collection, id),
        set: (collection, id, data) => {
          touched.push({ collection, id });
          innerTxn.set(collection, id, data);
        },
        update: (collection, id, partial) => {
          touched.push({ collection, id });
          innerTxn.update(collection, id, partial);
        },
      };
      return await fn(wrappedTxn);
    });

    for (const item of touched) {
      void this.primary
        .get(item.collection, item.id)
        .then((doc) => (doc ? mirrorDocumentToSupabase(item.collection, item.id, doc) : undefined))
        .catch(() => {});
    }

    return result;
  }
}
