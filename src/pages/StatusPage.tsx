import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Activity,
  ArrowLeft,
  RefreshCw,
  Bell,
} from 'lucide-react';
import { CamelliaAvatar } from '../services/camelliaService';

interface LiveServiceStatus {
  id: string;
  name: string;
  status: 'operational' | 'degraded' | 'offline' | 'disabled';
  detail: string;
}

interface LiveIncident {
  id: string;
  category?: string;
  severity?: string;
  summary?: string;
  description?: string;
  status?: string;
  createdAt: string;
}

export const StatusPage: React.FC = () => {
  const { showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [overall, setOverall] = useState<string>('loading');
  const [uptimeSeconds, setUptimeSeconds] = useState<number>(0);
  const [memoryMb, setMemoryMb] = useState<number>(0);
  const [checkedAt, setCheckedAt] = useState<string>('');
  const [services, setServices] = useState<LiveServiceStatus[]>([]);
  const [incidents, setIncidents] = useState<LiveIncident[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [subscribedEmail, setSubscribedEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeSuccess, setSubscribeSuccess] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/status');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load system status from server.');
        return;
      }
      setOverall(data.overall || 'degraded');
      setUptimeSeconds(Number(data.uptimeSeconds || 0));
      setMemoryMb(Number(data.memoryMb || 0));
      setCheckedAt(data.checkedAt || new Date().toISOString());
      setServices(Array.isArray(data.services) ? data.services : []);
      setIncidents(Array.isArray(data.incidents) ? data.incidents : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to connect to status endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscribedEmail.trim() || subscribing) return;
    setSubscribing(true);
    try {
      const res = await fetch('/api/status/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: subscribedEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('Subscription Failed', data.error || 'Invalid email address.', 'error');
        return;
      }
      setSubscribeSuccess(true);
      showToast('Subscribed', data.message || 'Subscribed to operational notices.', 'success');
    } catch (err: any) {
      showToast('Subscription Error', err?.message || 'Network error.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const formatUptime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h}h ${m}m ${s}s`;
  };

  const formatDhakaTime = (iso: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('en-GB', {
        timeZone: 'Asia/Dhaka',
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return iso;
    }
  };

  const renderStatusBadge = (status: LiveServiceStatus['status']) => {
    if (status === 'operational') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold bg-[#15803D]/10 dark:bg-[#34D399]/10 border-[#15803D]/30 dark:border-[#34D399]/35 text-[#15803D] dark:text-[#34D399]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Operational</span>
        </span>
      );
    }
    if (status === 'degraded') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold bg-[#F5A524]/15 border-[#F5A524]/40 text-[#B45309] dark:text-[#F5B544]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Degraded</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 border-[#B91C1C]/35 dark:border-[#FB7185]/40 text-[#B91C1C] dark:text-[#FB7185]">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status === 'disabled' ? 'Disabled' : 'Offline'}</span>
      </span>
    );
  };

  const isOperational = overall === 'operational';

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-6">
        <div className="space-y-1.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] hover:underline mb-1"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Return to M R S Home</span>
          </Link>
          <div className="flex items-center gap-3">
            <CamelliaAvatar size={34} />
            <h1 className="font-heading font-bold text-2xl sm:text-3xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
              System Status & Health
            </h1>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
            Live operational status queried directly from M R S runtime health checks.
          </p>
        </div>

        <button
          type="button"
          onClick={loadStatus}
          disabled={loading}
          className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{checkedAt ? `Last checked: ${formatDhakaTime(checkedAt)}` : 'Checking...'}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-[12px] bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 border border-[#B91C1C]/35 dark:border-[#FB7185]/35 text-[#B91C1C] dark:text-[#FB7185] text-sm flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Global Banner */}
      <div
        className={`mrs-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isOperational
            ? 'border-[#15803D]/35 dark:border-[#34D399]/35 bg-[#15803D]/[0.06] dark:bg-[#34D399]/[0.08]'
            : 'border-[#F5A524]/40 bg-[#F5A524]/10'
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-[12px] border flex items-center justify-center shrink-0 ${
              isOperational
                ? 'bg-[#15803D]/15 border-[#15803D]/35 text-[#15803D] dark:text-[#34D399]'
                : 'bg-[#F5A524]/20 border-[#F5A524]/40 text-[#B45309] dark:text-[#F5B544]'
            }`}
          >
            {isOperational ? <CheckCircle2 className="w-6 h-6" aria-hidden="true" /> : <AlertTriangle className="w-6 h-6" aria-hidden="true" />}
          </div>
          <div>
            <h2
              className={`font-heading font-bold text-lg ${
                isOperational
                  ? 'text-[#15803D] dark:text-[#34D399]'
                  : 'text-[#B45309] dark:text-[#F5B544]'
              }`}
            >
              {loading
                ? 'Checking system health...'
                : isOperational
                ? 'All Core Systems Operational'
                : 'Degraded / Pending Configuration'}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-0.5">
              Live status for database storage, AI pipelines, and payment ingestion bridges.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm tabular-nums">
          <div>
            <div className="text-xs text-[#475569] dark:text-[#9AA7BD]">Uptime</div>
            <div className="font-semibold text-[#0E7C86] dark:text-[#2CC4CF]">{formatUptime(uptimeSeconds)}</div>
          </div>
          <div>
            <div className="text-xs text-[#475569] dark:text-[#9AA7BD]">Memory RSS</div>
            <div className="font-semibold text-[#15803D] dark:text-[#34D399]">{memoryMb} MB</div>
          </div>
        </div>
      </div>

      {/* Card Grid Per Service */}
      <section aria-label="Infrastructure services" className="space-y-4">
        <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
          <span>Service Components</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((svc) => (
            <article key={svc.id} className="mrs-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
                    {svc.name}
                  </h3>
                  {renderStatusBadge(svc.status)}
                </div>
                <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">
                  {svc.detail}
                </p>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1F2A3D] text-xs text-[#475569] dark:text-[#9AA7BD] flex items-center justify-between gap-2">
                <span>Last checked</span>
                <span>{formatDhakaTime(checkedAt)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Incident History */}
      <section aria-label="Recorded incidents" className="space-y-4">
        <h2 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7] flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#B45309] dark:text-[#F5B544]" aria-hidden="true" />
          <span>Recorded Incidents ({incidents.length})</span>
        </h2>

        {incidents.length === 0 ? (
          <div className="mrs-card p-6 text-sm text-[#475569] dark:text-[#9AA7BD]">
            Zero operational incidents recorded.
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div key={inc.id} className="mrs-card p-5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#1F2A3D] pb-3">
                  <div>
                    <span className="text-xs font-mono text-[#0E7C86] dark:text-[#2CC4CF] font-semibold">{inc.id}</span>
                    <h3 className="font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7] mt-0.5">
                      {inc.summary || 'Operational Notice'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#475569] dark:text-[#9AA7BD]">{formatDhakaTime(inc.createdAt)}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2F6] dark:bg-[#172033] text-[#15803D] dark:text-[#34D399] font-semibold">
                      {inc.status || 'open'}
                    </span>
                  </div>
                </div>
                {inc.description && (
                  <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed">{inc.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Status Alert Subscription */}
      <section className="mrs-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
            <Bell className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF]" aria-hidden="true" />
            <span>Subscribe to Incident Updates</span>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
            Receive operational notices if any pipeline or payment connector degrades.
          </p>
        </div>

        {subscribeSuccess ? (
          <div className="text-sm border px-4 py-2.5 rounded-[12px] flex items-center gap-2 text-[#15803D] dark:text-[#34D399] bg-[#15803D]/10 border-[#15803D]/30">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Subscribed! You will receive status updates.</span>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            <input
              type="email"
              placeholder="you@domain.com"
              value={subscribedEmail}
              onChange={(e) => setSubscribedEmail(e.target.value)}
              required
              aria-label="Email address for status alerts"
              className="mrs-control min-h-[48px] px-3.5 py-2.5 text-sm border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] w-full sm:w-64"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="mrs-btn-primary px-5 text-sm whitespace-nowrap disabled:opacity-50"
            >
              {subscribing ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
