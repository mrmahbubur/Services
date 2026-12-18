import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  UploadCloud,
  ShieldCheck,
} from 'lucide-react';
import { testSupabaseConnection, SUPABASE_SQL_SCHEMA } from '../services/supabaseService';
import { copyTextToClipboard } from '../utils/clipboard';

interface TableDiagnostic {
  name: string;
  exists: boolean;
  rowCount: number | null;
  status: 'ready' | 'rls_locked' | 'missing' | 'error';
  detail?: string;
}

interface SupabaseStatusResponse {
  configured: boolean;
  reachable: boolean;
  latencyMs: number;
  projectRef: string | null;
  url: string | null;
  serviceRoleConfigured: boolean;
  jwksConfigured?: boolean;
  supabaseServerReady?: boolean;
  schemaReady: boolean;
  syncActive: boolean;
  database: string;
  rlsEnabled: boolean;
  tables: TableDiagnostic[];
  lastSyncAt: string | null;
  lastSyncError: string | null;
  syncedCount: number;
}

const TABLE_METADATA: Record<string, { desc: string; rls: string; accent: string }> = {
  mrs_orders: {
    desc: 'Full lifecycle state machine, intake specs & revisions',
    rls: 'RLS: Self read / Service sync',
    accent: 'text-emerald-400',
  },
  mrs_invoices: {
    desc: 'USD & BDT snapshots with reference code matching',
    rls: 'RLS: Immutable snapshots',
    accent: 'text-cyan-400',
  },
  mrs_payments: {
    desc: 'Normalized TrxIDs, check results & evidence files',
    rls: 'RLS: Tamper-proof logs',
    accent: 'text-amber-400',
  },
  mrs_clients: {
    desc: 'Hashed 6-digit PIN credentials & lockout timestamps',
    rls: 'RLS: Strict authentication',
    accent: 'text-purple-400',
  },
  mrs_deliverables: {
    desc: 'Watermarked previews & final unwatermarked assets',
    rls: 'RLS: HTTP 402 lock enforcement',
    accent: 'text-rose-400',
  },
  mrs_audit_logs: {
    desc: 'Immutable audit trail with IP address and action timestamps',
    rls: 'RLS: Append-only ledger',
    accent: 'text-teal-400',
  },
  mrs_store_records: {
    desc: 'JSONB mirror for messages, subscriptions, tickets & settings',
    rls: 'RLS: Service role only',
    accent: 'text-sky-400',
  },
};

export const SupabaseConsole: React.FC = () => {
  const [status, setStatus] = useState<SupabaseStatusResponse | null>(null);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; latencyMs: number } | null>(null);
  const [syncResult, setSyncResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/supabase/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (e) {
      console.warn('Could not fetch Supabase status:', e);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const handleTestConnection = async () => {
    setTesting(true);
    setSyncResult(null);
    try {
      const [clientRes] = await Promise.all([
        testSupabaseConnection(),
        fetchStatus(),
      ]);
      setTestResult(clientRes);
    } finally {
      setTesting(false);
    }
  };

  const handleBackfillSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/admin/supabase/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSyncResult({
          ok: true,
          message: `Synced ${data.syncedCount} record(s) to Supabase PostgreSQL.`,
        });
        await fetchStatus();
      } else {
        setSyncResult({
          ok: false,
          message: [data.error, data.hint].filter(Boolean).join(' '),
        });
      }
    } catch (err: any) {
      setSyncResult({
        ok: false,
        message: err?.message || 'Failed to execute Supabase backfill sync.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleCopySql = async () => {
    const ok = await copyTextToClipboard(SUPABASE_SQL_SCHEMA);
    if (ok) {
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    }
  };

  const badgeLabel = !status?.configured
    ? 'STANDBY READY'
    : !status.reachable
    ? 'UNREACHABLE'
    : !status.schemaReady
    ? 'SCHEMA PENDING'
    : status.syncActive
    ? 'SYNC ACTIVE'
    : 'CONNECTED (READ-ONLY)';

  const badgeClass =
    status?.syncActive
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : status?.configured && status?.reachable
      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
      : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const sqlEditorUrl = status?.projectRef
    ? `https://supabase.com/dashboard/project/${status.projectRef}/sql/new`
    : null;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-[#0D1526] border border-cyan-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-heading font-bold text-lg text-white">Supabase PostgreSQL Architecture</h3>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${badgeClass}`}>
                {badgeLabel}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Dual-persistence layer: Primary Firestore / durable store with PostgreSQL schema replication and Row-Level Security (RLS).
            </p>
            {status?.url && (
              <p className="text-[11px] font-mono text-slate-400 mt-1.5 flex flex-wrap items-center gap-3">
                <span>Cluster: <span className="text-cyan-300">{status.url}</span></span>
                {status.latencyMs > 0 && <span>Latency: {status.latencyMs} ms</span>}
                <span>JWKS Auth: {status.jwksConfigured ? 'Ready' : 'Not set'}</span>
                <span>Secret Key: {status.serviceRoleConfigured ? 'Configured' : 'Not set'}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {sqlEditorUrl && (
            <a
              href={sqlEditorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              <span>Open SQL Editor</span>
            </a>
          )}
          <button
            onClick={handleBackfillSync}
            disabled={syncing || !status?.configured}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 text-emerald-300 border border-emerald-500/30 font-semibold text-xs flex items-center gap-1.5 transition-all"
          >
            <UploadCloud className={`w-3.5 h-3.5 ${syncing ? 'animate-pulse' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Data Now'}</span>
          </button>
          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>{testing ? 'Testing...' : 'Test Supabase Ping'}</span>
          </button>
        </div>
      </div>

      {/* Activation Guidance if Schema or Service Role Key Pending */}
      {status?.configured && (!status.schemaReady || !status.serviceRoleConfigured) && (
        <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/25 text-xs space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Complete Setup Checklist</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
            {!status.schemaReady && (
              <li>
                Copy the SQL Migration script below and run it in your Supabase SQL Editor to create the 7{' '}
                <code className="text-cyan-300">mrs_*</code> tables and Row-Level Security policies.
              </li>
            )}
            {!status.serviceRoleConfigured && (
              <li>
                Add <code className="text-cyan-300">SUPABASE_SECRET_KEY</code> (your full unmasked <code className="text-cyan-300">sb_secret_...</code> key from Supabase API Keys) or <code className="text-cyan-300">SUPABASE_SERVICE_ROLE_KEY</code> to your server environment Secrets to enable automatic background PostgreSQL mirroring and one-click sync.
              </li>
            )}
          </ol>
        </div>
      )}

      {/* Ping Results Banner */}
      {testResult && (
        <div className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
          testResult.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          {testResult.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />}
          <div>
            <span className="font-bold block">{testResult.ok ? 'Ping Successful' : 'Notice'}</span>
            <span className="text-[11px] leading-relaxed">{testResult.message}</span>
            {testResult.latencyMs > 0 && <span className="text-[10px] font-mono block mt-1">Roundtrip Latency: {testResult.latencyMs} ms</span>}
          </div>
        </div>
      )}

      {/* Sync Result Banner */}
      {syncResult && (
        <div className={`p-4 rounded-xl border text-xs flex items-start gap-3 ${
          syncResult.ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          {syncResult.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />}
          <div>
            <span className="font-bold block">{syncResult.ok ? 'PostgreSQL Sync Complete' : 'Sync Notice'}</span>
            <span className="text-[11px] leading-relaxed">{syncResult.message}</span>
          </div>
        </div>
      )}

      {/* PostgreSQL Table Specifications */}
      <div className="space-y-3">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold block">
          Replicated Supabase PostgreSQL Tables (RLS Enabled)
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
          {Object.entries(TABLE_METADATA).map(([tableName, meta]) => {
            const diag = status?.tables?.find((t) => t.name === tableName);
            const stateLabel = !diag
              ? 'Checking'
              : diag.status === 'ready'
              ? `Ready (${diag.rowCount ?? 0} rows)`
              : diag.status === 'rls_locked'
              ? 'Ready (RLS Active)'
              : diag.status === 'missing'
              ? 'Pending SQL'
              : 'Error';
            const stateTone =
              diag?.exists
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700';

            return (
              <div key={tableName} className="p-4 rounded-xl bg-[#0D1526] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`${meta.accent} font-bold`}>{tableName}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border ${stateTone}`}>
                    {stateLabel}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 block font-sans">{meta.desc}</span>
                <span className="text-[10px] text-slate-500 block">{meta.rls}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* SQL Migration Script Copy Box */}
      <div className="p-5 rounded-2xl bg-[#0D1526] border border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="font-heading font-bold text-sm text-white">Supabase SQL Editor DDL Migration</h4>
            <p className="text-xs text-slate-400">Run this in your Supabase SQL Editor to create all tables, indexes, triggers, and strict RLS policies.</p>
          </div>
          <button
            onClick={handleCopySql}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono flex items-center gap-1.5 transition-colors border border-slate-700 shrink-0"
          >
            {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
          </button>
        </div>

        <pre className="p-4 rounded-xl bg-slate-950 font-mono text-[11px] text-cyan-300/90 border border-slate-800 max-h-56 overflow-y-auto leading-relaxed">
          {SUPABASE_SQL_SCHEMA}
        </pre>
      </div>
    </div>
  );
};
